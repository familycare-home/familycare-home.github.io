import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, test } from 'vitest'
import { changePassphrase, recoverKey } from '../src/features/recovery/Recovery'
import { clearDevice, getDevice, setDevice } from '../src/store/db'
import { lock, newVaultKeyBytes, toRecoveryKey, unlock, type LockedBox, type Secrets } from '../src/core/crypto'
import { toB64 } from '../src/core/bytes'

const secrets: Secrets = {
  vaultKey: '', token: 't', owner: 'o', repo: 'vault-data', role: 'editor', memberName: 'Asha',
}

beforeEach(async () => clearDevice())

describe('recovery', () => {
  test('recovery key round trip rejects wrong key', async () => {
    const raw = newVaultKeyBytes()
    const text = await toRecoveryKey(raw)
    expect(await recoverKey(text)).toBe(toB64(raw))
    await expect(recoverKey(text.slice(0, -2) + 'AA')).rejects.toThrow()
  })

  test('change passphrase re-locks the same secrets', async () => {
    const raw = newVaultKeyBytes()
    const vault = { ...secrets, vaultKey: toB64(raw) }
    await setDevice(await lock(vault, 'old passphrase'))
    await changePassphrase('old passphrase', 'new passphrase')
    const box = await getDevice<LockedBox>()
    expect(box).toBeDefined()
    await expect(unlock(box!, 'old passphrase')).rejects.toThrow('WRONG_PASSPHRASE')
    expect(await unlock(box!, 'new passphrase')).toEqual(vault)
  })
})
