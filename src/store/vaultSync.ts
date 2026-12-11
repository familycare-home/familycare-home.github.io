import { FAMILY_OWNER, FAMILY_REPO } from '../core/family'
import { getMeta, listOutbox, setMeta } from './db'
import { pull } from './pull'
import { pushOutbox } from './push'
import { getSecrets } from './session'
import { GitHubStore, type Snapshot } from './sync'

export async function syncVault(doFetch?: typeof fetch): Promise<{ uploaded: number; downloaded: number }> {
  const secrets = getSecrets()
  if (!secrets) throw new Error('LOCKED')
  if (secrets.owner !== FAMILY_OWNER || secrets.repo !== FAMILY_REPO) {
    throw new Error('FIXED_VAULT_REQUIRED')
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) throw new Error('OFFLINE')

  const store = new GitHubStore({
    owner: FAMILY_OWNER,
    repo: FAMILY_REPO,
    branch: 'main',
    token: secrets.token,
  }, doFetch)
  const queued = await listOutbox()
  const savedSnapshot = await getMeta<Snapshot>('syncSnapshot')
  const base = savedSnapshot ?? await store.snapshot()
  if (!savedSnapshot) await setMeta('syncSnapshot', base)

  const pushed = await pushOutbox(store, base)
  const result = await pull(store, pushed)
  await setMeta('syncSnapshot', result.snapshot)
  return { uploaded: queued.length, downloaded: result.downloaded }
}
