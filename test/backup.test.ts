import 'fake-indexeddb/auto'
import JSZip from 'jszip'
import { beforeEach, describe, expect, test } from 'vitest'
import { importVaultKey, newVaultKeyBytes, seal } from '../src/core/crypto'
import { utf8 } from '../src/core/bytes'
import type { PersonRecord } from '../src/core/types'
import { deleteBlob, getBlob, setBlob } from '../src/store/db'
import { exportEncryptedBackup, restoreEncryptedBackup } from '../src/store/backup'
import { lock, unlockSession } from '../src/store/session'

const person: PersonRecord = {
  id: 'backup-person',
  kind: 'person',
  updatedAt: '2026-12-11T00:00:00.000Z',
  updatedBy: 'test',
  fullName: 'Private Test Person',
  aliases: [],
  relation: 'Parent',
  allergies: [],
  conditions: [],
  emergencyContacts: [],
}
const recordPath = 'data/r/backup-person.enc'

describe('encrypted backup restore', () => {
  beforeEach(async () => {
    lock()
    await deleteBlob(recordPath)
    const key = await importVaultKey(newVaultKeyBytes())
    unlockSession(key, {
      vaultKey: 'key',
      token: 'token',
      owner: 'familycare-home',
      repo: 'vault-data',
      role: 'editor',
      memberName: 'Owner',
    })
  })

  test('round trips authenticated encrypted records without restoring plaintext', async () => {
    const key = await importVaultKey(newVaultKeyBytes())
    lock()
    unlockSession(key, {
      vaultKey: 'key',
      token: 'token',
      owner: 'familycare-home',
      repo: 'vault-data',
      role: 'editor',
      memberName: 'Owner',
    })
    const encrypted = await seal(key, recordPath, utf8(JSON.stringify(person)))
    await setBlob(recordPath, encrypted)
    const archive = await exportEncryptedBackup()
    await deleteBlob(recordPath)

    await expect(restoreEncryptedBackup(await archive.arrayBuffer())).resolves.toBe(1)
    expect(await getBlob(recordPath)).toEqual(encrypted)
    expect(new TextDecoder().decode(await getBlob(recordPath))).not.toContain(person.fullName)
  })

  test('validates every archive path and encrypted payload before writing any file', async () => {
    const key = await importVaultKey(newVaultKeyBytes())
    const zip = new JSZip()
    zip.file(recordPath, await seal(key, recordPath, utf8(JSON.stringify(person))))
    zip.file('data/f/invalid.enc', new Uint8Array([1, 2, 3]))
    await expect(restoreEncryptedBackup(await zip.generateAsync({ type: 'arraybuffer' }))).rejects.toThrow()
    expect(await getBlob(recordPath)).toBeUndefined()

    const unsafe = new JSZip()
    unsafe.file('../outside.enc', new Uint8Array([1]))
    await expect(restoreEncryptedBackup(await unsafe.generateAsync({ type: 'arraybuffer' }))).rejects.toThrow('Unsupported backup path')
  })

  test('never overwrites existing local data and blocks viewer restoration', async () => {
    const key = await importVaultKey(newVaultKeyBytes())
    unlockSession(key, {
      vaultKey: 'key',
      token: 'token',
      owner: 'familycare-home',
      repo: 'vault-data',
      role: 'editor',
      memberName: 'Owner',
    })
    const original = await seal(key, recordPath, utf8(JSON.stringify(person)))
    const replacement = await seal(key, recordPath, utf8(JSON.stringify({ ...person, fullName: 'Replacement' })))
    await setBlob(recordPath, original)
    const zip = new JSZip()
    zip.file(recordPath, replacement)
    await expect(restoreEncryptedBackup(await zip.generateAsync({ type: 'arraybuffer' }))).resolves.toBe(0)
    expect(await getBlob(recordPath)).toEqual(original)

    unlockSession(key, {
      vaultKey: 'key',
      token: 'token',
      owner: 'familycare-home',
      repo: 'vault-data',
      role: 'viewer',
      memberName: 'Viewer',
    })
    await expect(restoreEncryptedBackup(await zip.generateAsync({ type: 'arraybuffer' }))).rejects.toThrow('VIEWER_READ_ONLY')
  })
})
