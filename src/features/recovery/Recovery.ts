import { fromB64, toB64 } from '../../core/bytes'
import { fromRecoveryKey, lock, toRecoveryKey, unlock, type LockedBox, type Secrets } from '../../core/crypto'
import { getDevice, setDevice } from '../../store/db'

export async function changePassphrase(oldPassphrase: string, newPassphrase: string): Promise<void> {
  const box = await getDevice<LockedBox>()
  if (!box) throw new Error('NO_VAULT')
  const secrets = await unlock(box, oldPassphrase)
  const next = await lock(secrets, newPassphrase)
  await setDevice(next)
}

export async function recoverKey(vaultKeyText: string): Promise<string> {
  const key = await fromRecoveryKey(vaultKeyText)
  return toB64(key)
}

export function recoveryGroups(vaultKeyText: string): string[] {
  return vaultKeyText.split('-')
}

export async function createRecoverySheet(secrets: Secrets): Promise<{ key: string; groups: string[] }> {
  const key = await toRecoveryKey(fromB64(secrets.vaultKey))
  return { key, groups: recoveryGroups(key) }
}
