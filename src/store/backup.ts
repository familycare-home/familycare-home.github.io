import JSZip from 'jszip'
import { fromUtf8 } from '../core/bytes'
import { open } from '../core/crypto'
import { getSecrets, getVaultKey } from './session'
import { db, getBlob, listBlobPaths } from './db'
import { recordPath } from './repo'

const MAX_BACKUP_FILE_SIZE = 800 * 1024 * 1024
const MAX_BACKUP_FILES = 10_000
const MAX_BACKUP_UNPACKED_SIZE = 800 * 1024 * 1024

function declaredUncompressedSize(entry: { name: string }): number {
  const internalData: unknown = Reflect.get(entry, '_data')
  if (!internalData || typeof internalData !== 'object') {
    throw new Error(`Backup entry has no size metadata: ${entry.name}`)
  }
  const size: unknown = Reflect.get(internalData, 'uncompressedSize')
  if (typeof size !== 'number' || !Number.isSafeInteger(size) || size < 0) {
    throw new Error(`Backup entry has invalid size metadata: ${entry.name}`)
  }
  return size
}

function validBackupPath(path: string): boolean {
  return /^data\/(?:r|f)\/[A-Za-z0-9_-]+\.enc$/.test(path)
}

export async function exportEncryptedBackup(): Promise<Blob> {
  const zip = new JSZip()
  for (const path of await listBlobPaths()) {
    if (!path.startsWith('data/')) continue
    const blob = await getBlob(path)
    if (blob) zip.file(path, blob)
  }
  return zip.generateAsync({ type: 'blob' })
}

export async function restoreEncryptedBackup(data: ArrayBuffer): Promise<number> {
  if (data.byteLength > MAX_BACKUP_FILE_SIZE) throw new Error('Backup archive exceeds 800 MB.')
  const key = getVaultKey()
  if (!key || !getSecrets()) throw new Error('Unlock the vault before restoring a backup.')
  if (getSecrets()?.role !== 'editor') throw new Error('VIEWER_READ_ONLY')

  const zip = await JSZip.loadAsync(data)
  const entries = Object.values(zip.files).filter((entry) => !entry.dir)
  if (entries.length > MAX_BACKUP_FILES) throw new Error('Backup contains too many files.')
  let total = 0
  for (const entry of entries) {
    if (!validBackupPath(entry.name)) throw new Error(`Unsupported backup path: ${entry.name}`)
    total += declaredUncompressedSize(entry)
    if (total > MAX_BACKUP_UNPACKED_SIZE) throw new Error('Backup unpacked size exceeds 800 MB.')
  }
  if (!entries.length) throw new Error('Backup contains no encrypted data files.')

  const restored = new Map<string, Uint8Array>()
  for (const entry of entries) {
    const encrypted = Uint8Array.from(await entry.async('uint8array'))
    const plain = await open(key, entry.name, encrypted)
    if (entry.name.startsWith('data/r/')) {
      const record = JSON.parse(fromUtf8(plain)) as { id?: unknown }
      if (typeof record.id !== 'string' || recordPath(record.id) !== entry.name) {
        throw new Error(`Record identity does not match backup path: ${entry.name}`)
      }
    }
    restored.set(entry.name, encrypted)
  }

  const database = await db()
  const transaction = database.transaction('blobs', 'readwrite')
  let restoredCount = 0
  for (const [path, encrypted] of restored) {
    if (await transaction.store.get(path)) continue
    await transaction.store.put(encrypted, path)
    restoredCount++
  }
  await transaction.done
  return restoredCount
}
