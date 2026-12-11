import { beforeEach, describe, expect, test } from 'vitest'
import { importVaultKey, newVaultKeyBytes, type Secrets } from '../src/core/crypto'
import {
  getDecryptedRecord,
  getSecrets,
  getVaultKey,
  isUnlocked,
  lock,
  setDecryptedRecord,
  unlockSession,
} from '../src/store/session'

const secrets: Secrets = {
  vaultKey: 'k',
  token: 't',
  owner: 'o',
  repo: 'r',
  role: 'editor',
  memberName: 'Asha',
}

beforeEach(() => lock())

describe('in-memory session', () => {
  test('lock clears keys, secrets, and decrypted records', async () => {
    const key = await importVaultKey(newVaultKeyBytes())
    unlockSession(key, secrets)
    setDecryptedRecord('person-one', { fullName: 'Ramesh Kumar Sharma' })

    expect(isUnlocked()).toBe(true)
    expect(getVaultKey()).toBe(key)
    expect(getSecrets()).toEqual(secrets)
    expect(getDecryptedRecord('person-one')).toEqual({ fullName: 'Ramesh Kumar Sharma' })

    lock()

    expect(isUnlocked()).toBe(false)
    expect(getVaultKey()).toBeNull()
    expect(getSecrets()).toBeNull()
    expect(getDecryptedRecord('person-one')).toBeUndefined()
  })
})
