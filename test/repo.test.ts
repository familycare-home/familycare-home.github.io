import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, test } from 'vitest'
import { importVaultKey, newVaultKeyBytes } from '../src/core/crypto'
import type { PersonRecord } from '../src/core/types'
import { get, put, remove } from '../src/store/repo'
import { getBlob, clearOutbox } from '../src/store/db'
import { lock, unlockSession } from '../src/store/session'

const person: PersonRecord = {
  id: 'person-one',
  kind: 'person',
  updatedAt: '2026-12-11',
  updatedBy: 'device',
  fullName: 'Ramesh Kumar Sharma',
  aliases: ['R K Sharma'],
  dob: '1962-03-04',
  relation: 'Father',
  allergies: [],
  conditions: [],
  emergencyContacts: [],
}

describe('encrypted record repository', () => {
  beforeEach(async () => {
    lock()
    await clearOutbox()
  })

  test('round trips and cache contains no plain text', async () => {
    const key = await importVaultKey(newVaultKeyBytes())
    unlockSession(key, {
      vaultKey: 'k', token: '', owner: '', repo: '', role: 'editor', memberName: '',
    })
    await put(person)
    expect(await get<PersonRecord>(person.id)).toEqual(person)
    const encrypted = await getBlob(`data/r/${person.id}.enc`)
    expect(new TextDecoder().decode(encrypted)).not.toContain(person.fullName)
  })

  test('remove queues deletion and removes cache', async () => {
    const key = await importVaultKey(newVaultKeyBytes())
    unlockSession(key, {
      vaultKey: 'k', token: '', owner: '', repo: '', role: 'editor', memberName: '',
    })
    await put(person)
    await remove(person.id, 'base-sha')
    expect(await get(person.id)).toBeUndefined()
  })

  test('viewer sessions cannot create or remove encrypted records', async () => {
    const key = await importVaultKey(newVaultKeyBytes())
    unlockSession(key, {
      vaultKey: 'k', token: '', owner: '', repo: '', role: 'viewer', memberName: 'Viewer',
    })
    await expect(put(person)).rejects.toThrow('VIEWER_READ_ONLY')
    await expect(remove(person.id)).rejects.toThrow('VIEWER_READ_ONLY')
  })
})
