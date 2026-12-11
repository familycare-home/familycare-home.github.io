import { describe, expect, test } from 'vitest'
import { ConflictError, GitHubStore, friendlyGitHubError } from '../src/store/sync'
import { fromUtf8, fromB64, toB64, utf8 } from '../src/core/bytes'

function fakeGitHub() {
  let n = 0
  const blobs = new Map<string, string>()
  const trees = new Map<string, Map<string, string>>([['t0', new Map()]])
  const commits = new Map<string, { tree: string; parent?: string }>([['c0', { tree: 't0' }]])
  let head = 'c0'
  const hooks: { beforePatch?: () => Promise<void> } = {}
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
  const fetcher: typeof fetch = async (input, init) => {
    const url = String(input).replace(/.*\/repos\/o\/r/, '')
    const body = init?.body ? JSON.parse(String(init.body)) : null
    const method = init?.method
    if (url === '/git/ref/heads/main') return reply({ object: { sha: head } })
    if (url === '/git/blobs') {
      const sha = 'b' + toB64(fromB64(body.content))
      blobs.set(sha, body.content)
      return reply({ sha }, 201)
    }
    if (url.startsWith('/git/blobs/')) return reply({ content: blobs.get(url.slice(11)) })
    if (url.startsWith('/git/commits/')) return reply({ tree: { sha: commits.get(url.slice(13))!.tree } })
    if (url === '/git/commits') {
      const sha = 'c' + ++n
      commits.set(sha, { tree: body.tree, parent: body.parents[0] })
      return reply({ sha }, 201)
    }
    if (url === '/git/trees') {
      const files = new Map(trees.get(body.base_tree)!)
      for (const entry of body.tree) {
        if (entry.sha === null) files.delete(entry.path)
        else files.set(entry.path, entry.sha)
      }
      const sha = 't' + ++n
      trees.set(sha, files)
      return reply({ sha }, 201)
    }
    if (url.startsWith('/git/trees/')) {
      const files = trees.get(url.slice(11).split('?')[0]!)!
      return reply({ truncated: false, tree: [...files].map(([path, sha]) => ({ path, sha, type: 'blob' })) })
    }
    if (method === 'PATCH') {
      const hook = hooks.beforePatch
      hooks.beforePatch = undefined
      await hook?.()
      if (commits.get(body.sha)!.parent !== head) return reply({ message: 'not a fast forward' }, 422)
      head = body.sha
      return reply({})
    }
    return reply({}, 404)
  }
  return { fetcher, hooks }
}

const ref = { owner: 'o', repo: 'r', branch: 'main', token: 'x' }

describe('GitHub sync', () => {
  test('maps friendly sync errors', () => {
    expect(friendlyGitHubError(401)).toContain('expired')
    expect(friendlyGitHubError(403)).toContain('write permission')
    expect(friendlyGitHubError(404)).toContain('permission')
    expect(friendlyGitHubError(429)).toContain('rate limit')
  })
  test('write, read back, and delete', async () => {
    const store = new GitHubStore(ref, fakeGitHub().fetcher)
    const snap = await store.commit(await store.snapshot(), [{ path: 'data/a.enc', data: utf8('one') }])
    expect(fromUtf8(await store.readBlob(snap.files.get('data/a.enc')!))).toBe('one')
    await store.commit(snap, [{ path: 'data/a.enc', data: null }])
    expect((await store.snapshot()).files.size).toBe(0)
  })

  test('different files both succeed', async () => {
    const store = new GitHubStore(ref, fakeGitHub().fetcher)
    const base = await store.snapshot()
    await store.commit(base, [{ path: 'data/a.enc', data: utf8('a') }])
    await store.commit(base, [{ path: 'data/b.enc', data: utf8('b') }])
    expect((await store.snapshot()).files.size).toBe(2)
  })

  test('same file raises conflict', async () => {
    const store = new GitHubStore(ref, fakeGitHub().fetcher)
    const base = await store.snapshot()
    await store.commit(base, [{ path: 'data/a.enc', data: utf8('mum') }])
    await expect(store.commit(base, [{ path: 'data/a.enc', data: utf8('dad') }])).rejects.toBeInstanceOf(ConflictError)
  })

  test('push race retries', async () => {
    const fake = fakeGitHub()
    const store = new GitHubStore(ref, fake.fetcher)
    const base = await store.snapshot()
    fake.hooks.beforePatch = async () => {
      await store.commit(await store.snapshot(), [{ path: 'data/z.enc', data: utf8('z') }])
    }
    await store.commit(base, [{ path: 'data/a.enc', data: utf8('a') }])
    expect((await store.snapshot()).files.size).toBe(2)
  })
})
