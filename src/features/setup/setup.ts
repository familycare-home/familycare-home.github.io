import { FAMILY_OWNER, FAMILY_REPO, FAMILY_REPO_FULL_NAME } from '../../core/family'
import { GitHubStore, type Snapshot } from '../../store/sync'

export class SetupError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export interface RepoAccess {
  private: boolean
  read: boolean
  write: boolean
}

export async function testConnection(
  token: string,
  doFetch: typeof fetch = (...args) => fetch(...args),
  requireWrite = false,
): Promise<RepoAccess> {
  if (!token.trim()) throw new SetupError(401, 'A token is required.')
  const response = await doFetch(`https://api.github.com/repos/${FAMILY_OWNER}/${FAMILY_REPO}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
    },
    cache: 'no-store',
  })
  if (response.status === 401) throw new SetupError(401, 'Token expired or invalid.')
  if (response.status === 404) throw new SetupError(404, 'Repository not found or token lacks access.')
  if (!response.ok) throw new SetupError(response.status, 'Could not test the connection.')
  const data = await response.json() as {
    private?: boolean
    full_name?: string
    permissions?: { pull?: boolean; push?: boolean }
  }
  if (data.full_name !== FAMILY_REPO_FULL_NAME) {
    throw new SetupError(404, 'The configured family vault repository was not found.')
  }
  if (data.private !== true) throw new SetupError(403, 'The family vault repository must be private.')
  const read = data.permissions?.pull === true
  const write = data.permissions?.push === true
  if (!read) throw new SetupError(403, 'The token does not have read access to the family vault.')
  if (requireWrite && !write) throw new SetupError(403, 'Owner setup requires write access.')
  return { private: true, read, write }
}

export async function initializeOwnerVault(
  token: string,
  doFetch: typeof fetch = (...args) => fetch(...args),
): Promise<Snapshot> {
  await testConnection(token, doFetch, true)
  const store = new GitHubStore({
    owner: FAMILY_OWNER,
    repo: FAMILY_REPO,
    branch: 'main',
    token,
  }, doFetch)
  const snapshot = await store.snapshot()
  if ([...snapshot.files.keys()].some((path) => path.startsWith('data/'))) {
    throw new SetupError(409, 'This vault already contains data. Use Recover or Join instead of creating a new key.')
  }
  return snapshot
}
