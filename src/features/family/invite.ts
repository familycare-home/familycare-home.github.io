import type { Secrets } from '../../core/crypto'
import { FAMILY_OWNER, FAMILY_REPO } from '../../core/family'
import { SetupError, testConnection } from '../setup/setup'

export async function verifyInvite(
  secrets: Secrets,
  doFetch: typeof fetch = (...args) => fetch(...args),
): Promise<void> {
  if (secrets.owner !== FAMILY_OWNER || secrets.repo !== FAMILY_REPO) {
    throw new SetupError(404, 'This invite points to a different vault repository.')
  }
  await testConnection(secrets.token, doFetch)
}
