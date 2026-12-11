import 'fake-indexeddb/auto'
import { describe, expect, test, vi } from 'vitest'
import { ConflictError, GitHubStore, friendlyGitHubError } from '../src/store/sync'
import { fromUtf8, fromB64, toB64, utf8 } from '../src/core/bytes'
import { importVaultKey, newVaultKeyBytes, seal } from '../src/core/crypto'
import type { PersonRecord } from '../src/core/types'
import { clearOutbox, deleteBlob, getBlob, listOutbox, setMeta } from '../src/store/db'
import { unlockSession } from '../src/store/session'
import { put } from '../src/store/repo'
import { get } from '../src/store/repo'
import { inspectConflicts, resolveVaultConflict, syncVault } from '../src/store/vaultSync'

function fakeGitHub() {
  let n = 0
  const blobs = new Map<string, string>()
  const trees = new Map<string, Map<string, string>>([['t0', new Map()]])
  const commits = new Map<string, { tree: string; parent?: string }>([['c0', { tree: 't0' }]])
  let head = 'c0'
  const hooks: { beforePatch?: () => Promise<void> } = {}
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
  const fetcher: typeof fetch = async (input, init) => {
    const url = String(input).replace(/.*\/repos\/[^/]+\/[^/]+/, '')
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

async function prepareConflict() {
  vi.stubGlobal('navigator', { onLine: true })
  const id = `conflict-${crypto.randomUUID()}`
  const path = `data/r/${id}.enc`
  await clearOutbox()
  await deleteBlob(path)
  await setMeta('syncSnapshot', undefined)
  const key = await importVaultKey(newVaultKeyBytes())
  unlockSession(key, {
    vaultKey: 'test-key',
    token: 'test-token',
    owner: 'familycare-home',
    repo: 'vault-data',
    role: 'editor',
    memberName: 'Test',
  })
  const local: PersonRecord = {
    id,
    kind: 'person',
    updatedAt: new Date().toISOString(),
    updatedBy: 'test',
    fullName: 'Local Synthetic Person',
    aliases: [],
    relation: 'Parent',
    allergies: [],
    conditions: [],
    emergencyContacts: [],
  }
  const remoteRecord = { ...local, fullName: 'Remote Synthetic Person' }
  const fake = fakeGitHub()
  const remote = new GitHubStore({ owner: 'familycare-home', repo: 'vault-data', branch: 'main', token: 'test-token' }, fake.fetcher)
  await syncVault(fake.fetcher)
  await put(local)
  await remote.commit(await remote.snapshot(), [{
    path,
    data: await seal(key, path, utf8(JSON.stringify(remoteRecord))),
  }])
  await expect(syncVault(fake.fetcher)).rejects.toBeInstanceOf(ConflictError)
  const [conflict] = await inspectConflicts([path], fake.fetcher)
  if (!conflict) throw new Error('Expected conflict versions.')
  return { id, path, local, remoteRecord, fake, conflict }
}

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

  test('syncVault uploads only encrypted record bytes and clears successful writes', async () => {
    vi.stubGlobal('navigator', { onLine: true })
    const id = `sync-test-${crypto.randomUUID()}`
    const path = `data/r/${id}.enc`
    await clearOutbox()
    await deleteBlob(path)
    await setMeta('syncSnapshot', undefined)
    const key = await importVaultKey(newVaultKeyBytes())
    unlockSession(key, {
      vaultKey: 'test-key',
      token: 'test-token',
      owner: 'familycare-home',
      repo: 'vault-data',
      role: 'editor',
      memberName: 'Test',
    })
    const record: PersonRecord = {
      id,
      kind: 'person',
      updatedAt: new Date().toISOString(),
      updatedBy: 'test',
      fullName: 'Synthetic Family Member',
      aliases: [],
      relation: 'Parent',
      allergies: [],
      conditions: [],
      emergencyContacts: [],
    }
    const fake = fakeGitHub()
    const remote = new GitHubStore({
      owner: 'familycare-home',
      repo: 'vault-data',
      branch: 'main',
      token: 'test-token',
    }, fake.fetcher)

    await syncVault(fake.fetcher)
    const remotePath = 'data/r/remote-record.enc'
    await deleteBlob(remotePath)
    const remoteRecord = await seal(key, remotePath, utf8('remote encrypted content'))
    await remote.commit(await remote.snapshot(), [{ path: remotePath, data: remoteRecord }])
    await put(record)
    await put({ ...record, fullName: 'Latest Synthetic Name' })

    const result = await syncVault(fake.fetcher)
    const snapshot = await remote.snapshot()
    const encryptedRemote = await remote.readBlob(snapshot.files.get(path)!)

    expect(result.uploaded).toBe(2)
    expect(result.downloaded).toBe(2)
    expect(snapshot.files.has(path)).toBe(true)
    expect(await getBlob(remotePath)).toEqual(remoteRecord)
    expect(fromUtf8(encryptedRemote)).not.toContain('Latest Synthetic Name')
    expect(encryptedRemote).toEqual(await getBlob(path))
    expect(await listOutbox()).toEqual([])
  })

  test('conflicts show decrypted versions and keep the explicitly selected local version', async () => {
    const { id, local, fake, conflict } = await prepareConflict()
    expect((conflict.mine as PersonRecord).fullName).toBe(local.fullName)
    expect((conflict.theirs as PersonRecord).fullName).toBe('Remote Synthetic Person')

    await resolveVaultConflict(conflict, 'mine', fake.fetcher)
    await syncVault(fake.fetcher)
    expect((await get<PersonRecord>(id))?.fullName).toBe(local.fullName)
  })

  test('choosing the remote conflict version discards the queued local write', async () => {
    const { id, fake, conflict, remoteRecord } = await prepareConflict()
    await resolveVaultConflict(conflict, 'theirs', fake.fetcher)
    await syncVault(fake.fetcher)
    expect((await get<PersonRecord>(id))?.fullName).toBe(remoteRecord.fullName)
    expect(await listOutbox()).toEqual([])
  })
})
