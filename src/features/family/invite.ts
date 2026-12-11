import { lock, type LockedBox, type Secrets } from '../../core/crypto'
import { WORD_LIST } from '../../core/passphrase'
import { FAMILY_OWNER, FAMILY_REPO } from '../../core/family'
import { SetupError, testConnection } from '../setup/setup'

export function generateInviteCode(indexes = Array.from(crypto.getRandomValues(new Uint32Array(6)))): string {
  if (indexes.length !== 6 || indexes.some((index) => !Number.isSafeInteger(index) || index < 0)) {
    throw new Error('Invite code entropy must contain six non-negative integers.')
  }
  return indexes.map((index) => WORD_LIST[index % WORD_LIST.length]).join(' ')
}

export async function createInvite(
  ownerSecrets: Secrets,
  memberToken: string,
  memberName: string,
  role: 'editor' | 'viewer',
  doFetch: typeof fetch = (...args) => fetch(...args),
  randomIndexes?: number[],
): Promise<{ code: string; box: LockedBox }> {
  if (!memberName.trim()) throw new SetupError(400, 'Enter the member name.')
  await testConnection(memberToken, doFetch, role === 'editor')
  const code = generateInviteCode(randomIndexes)
  const box = await lock({
    ...ownerSecrets,
    token: memberToken.trim(),
    owner: FAMILY_OWNER,
    repo: FAMILY_REPO,
    role,
    memberName: memberName.trim(),
  }, code)
  return { code, box }
}

export async function verifyInvite(
  secrets: Secrets,
  doFetch: typeof fetch = (...args) => fetch(...args),
): Promise<void> {
  if (secrets.owner !== FAMILY_OWNER || secrets.repo !== FAMILY_REPO) {
    throw new SetupError(404, 'This invite points to a different vault repository.')
  }
  await testConnection(secrets.token, doFetch)
}
