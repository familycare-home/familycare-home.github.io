import { FAMILY_OWNER, FAMILY_REPO } from '../core/family'
import { fromUtf8 } from '../core/bytes'
import { open } from '../core/crypto'
import { addOutbox, deleteBlob, deleteOutbox, getBlob, getMeta, listOutbox, setBlob, setMeta } from './db'
import { pull } from './pull'
import { pushOutbox } from './push'
import { getSecrets, getVaultKey } from './session'
import { ConflictError, GitHubStore, type Snapshot } from './sync'

export interface SyncConflict {
  path: string
  mine: unknown
  theirs: unknown
  remoteSha: string | null
}

function createStore(doFetch?: typeof fetch): GitHubStore {
  const secrets = getSecrets()
  if (!secrets) throw new Error('LOCKED')
  if (secrets.owner !== FAMILY_OWNER || secrets.repo !== FAMILY_REPO) {
    throw new Error('FIXED_VAULT_REQUIRED')
  }
  return new GitHubStore({
    owner: FAMILY_OWNER,
    repo: FAMILY_REPO,
    branch: 'main',
    token: secrets.token,
  }, doFetch)
}

async function versionValue(path: string, encrypted?: Uint8Array): Promise<unknown> {
  if (!encrypted) return { status: 'Deleted' }
  const key = getVaultKey()
  if (!key) throw new Error('LOCKED')
  const plain = await open(key, path, new Uint8Array(encrypted))
  if (path.startsWith('data/r/')) return JSON.parse(fromUtf8(plain)) as unknown
  return { status: 'Document file', sizeBytes: plain.byteLength }
}

export async function syncVault(doFetch?: typeof fetch): Promise<{ uploaded: number; downloaded: number }> {
  const secrets = getSecrets()
  if (!secrets) throw new Error('LOCKED')
  if (typeof navigator !== 'undefined' && !navigator.onLine) throw new Error('OFFLINE')

  const store = createStore(doFetch)
  const queued = await listOutbox()
  const savedSnapshot = await getMeta<Snapshot>('syncSnapshot')
  const base = savedSnapshot ?? await store.snapshot()
  if (!savedSnapshot) await setMeta('syncSnapshot', base)

  await pushOutbox(store, base)
  const result = await pull(store, base)
  await setMeta('syncSnapshot', result.snapshot)
  return { uploaded: queued.length, downloaded: result.downloaded }
}

export async function inspectConflicts(paths: string[], doFetch?: typeof fetch): Promise<SyncConflict[]> {
  const store = createStore(doFetch)
  const snapshot = await store.snapshot()
  const outbox = await listOutbox()
  const key = getVaultKey()
  if (!key) throw new Error('LOCKED')

  return Promise.all(paths.map(async (path) => {
    const pending = outbox.filter((entry) => entry.path === path).sort((a, b) => a.createdAt - b.createdAt)
    const mineDeleted = pending.at(-1)?.type === 'delete'
    const local = mineDeleted ? undefined : await getBlob(path)
    const remoteSha = snapshot.files.get(path) ?? null
    const theirs = remoteSha ? await store.readBlob(remoteSha) : undefined
    return {
      path,
      mine: await versionValue(path, local),
      theirs: await versionValue(path, theirs),
      remoteSha,
    }
  }))
}

export async function resolveVaultConflict(
  conflict: SyncConflict,
  choice: 'mine' | 'theirs',
  doFetch?: typeof fetch,
): Promise<void> {
  const secrets = getSecrets()
  if (!secrets) throw new Error('LOCKED')
  if (secrets.role !== 'editor') throw new Error('VIEWER_READ_ONLY')
  const store = createStore(doFetch)
  const snapshot = await store.snapshot()
  const remoteSha = snapshot.files.get(conflict.path) ?? null
  if (remoteSha !== conflict.remoteSha) throw new ConflictError([conflict.path])

  const entries = (await listOutbox()).filter((entry) => entry.path === conflict.path)
  if (choice === 'mine') {
    if (entries.length === 0) throw new Error('CONFLICT_NOT_PENDING')
    for (const entry of entries) {
      await addOutbox({ ...entry, baseSha: remoteSha ?? undefined })
    }
    return
  }

  const remoteBlob = remoteSha ? await store.readBlob(remoteSha) : undefined
  if (remoteBlob) await setBlob(conflict.path, new Uint8Array(remoteBlob))
  else await deleteBlob(conflict.path)
  for (const entry of entries) await deleteOutbox(entry.id)
}
