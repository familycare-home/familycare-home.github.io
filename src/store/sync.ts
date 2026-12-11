import type { Bytes } from '../core/bytes'
import { fromB64, toB64 } from '../core/bytes'

export interface RepoRef { owner: string; repo: string; branch: string; token: string }
export interface Snapshot { commit: string; tree: string; files: Map<string, string> }
export interface Change { path: string; data: Bytes | null }

export class GitHubError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}
export class ConflictError extends Error {
  paths: string[]
  constructor(paths: string[]) {
    super(`CONFLICT: ${paths.join(', ')}`)
    this.paths = paths
  }
}

export function friendlyGitHubError(status: number): string {
  if (status === 401) return 'The token expired. Open Setup to add a new token.'
  if (status === 403) return 'The token does not have write permission for this private repository.'
  if (status === 404) return 'Repository or write permission was not found.'
  if (status === 429) return 'GitHub rate limit reached. Wait and try again.'
  return 'Sync could not finish. Check your connection and try again.'
}

type Fetch = typeof fetch

export class GitHubStore {
  private ref: RepoRef
  private doFetch: Fetch
  constructor(ref: RepoRef, doFetch: Fetch = (...args) => fetch(...args)) {
    this.ref = ref
    this.doFetch = doFetch
  }

  private async api<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await this.doFetch(
      `https://api.github.com/repos/${this.ref.owner}/${this.ref.repo}${path}`, {
        method,
        cache: 'no-store',
        headers: {
          Authorization: `Bearer ${this.ref.token}`,
          Accept: 'application/vnd.github+json',
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      })
    if (!res.ok) throw new GitHubError(res.status, `${method} ${path} -> ${res.status}`)
    return (await res.json()) as T
  }

  async snapshot(): Promise<Snapshot> {
    const head = await this.api<{ object: { sha: string } }>('GET', `/git/ref/heads/${this.ref.branch}`)
    const commit = await this.api<{ tree: { sha: string } }>('GET', `/git/commits/${head.object.sha}`)
    const tree = await this.api<{ truncated: boolean; tree: { path: string; type: string; sha: string }[] }>(
      'GET', `/git/trees/${commit.tree.sha}?recursive=1`)
    if (tree.truncated) throw new Error('TREE_TRUNCATED')
    return {
      commit: head.object.sha,
      tree: commit.tree.sha,
      files: new Map(tree.tree.filter((entry) => entry.type === 'blob').map((entry) => [entry.path, entry.sha])),
    }
  }

  async readBlob(sha: string): Promise<Bytes> {
    const blob = await this.api<{ content: string }>('GET', `/git/blobs/${sha}`)
    return fromB64(blob.content)
  }

  async commit(base: Snapshot, changes: Change[], attempts = 4): Promise<Snapshot> {
    const blobs = new Map<string, string | null>()
    for (const change of changes) {
      if (change.data === null) {
        blobs.set(change.path, null)
        continue
      }
      const blob = await this.api<{ sha: string }>('POST', '/git/blobs',
        { content: toB64(change.data), encoding: 'base64' })
      blobs.set(change.path, blob.sha)
    }
    for (let i = 0; i < attempts; i++) {
      const head = await this.snapshot()
      const clashes = changes.map((change) => change.path)
        .filter((path) => head.files.get(path) !== base.files.get(path))
      if (clashes.length) throw new ConflictError(clashes)
      const tree = await this.api<{ sha: string }>('POST', '/git/trees', {
        base_tree: head.tree,
        tree: [...blobs]
          .filter(([path, sha]) => sha !== null || head.files.has(path))
          .map(([path, sha]) => ({ path, mode: '100644', type: 'blob', sha })),
      })
      const commit = await this.api<{ sha: string }>('POST', '/git/commits',
        { message: 'sync', tree: tree.sha, parents: [head.commit] })
      try {
        await this.api('PATCH', `/git/refs/heads/${this.ref.branch}`, { sha: commit.sha, force: false })
      } catch (error) {
        if (error instanceof GitHubError && error.status === 422) continue
        throw error
      }
      const files = new Map(head.files)
      for (const [path, sha] of blobs) {
        if (sha === null) files.delete(path)
        else files.set(path, sha)
      }
      return { commit: commit.sha, tree: tree.sha, files }
    }
    throw new Error('SYNC_BUSY')
  }
}
