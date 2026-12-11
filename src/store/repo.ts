import { utf8, fromUtf8 } from '../core/bytes'
import { open, seal } from '../core/crypto'
import type { VaultRecord } from '../core/types'
import { addOutbox, deleteBlob, getBlob, getMeta, setBlob } from './db'
import { getSecrets, getVaultKey } from './session'
import type { Snapshot } from './sync'
import { requestSync } from './syncEngine'

export function recordPath(id: string): string {
  return `data/r/${id}.enc`
}

function assertWritable() {
  const secrets = getSecrets()
  if (!secrets || !getVaultKey()) throw new Error('LOCKED')
  if (secrets.role !== 'editor') throw new Error('VIEWER_READ_ONLY')
}

export async function put(record: VaultRecord, baseSha?: string): Promise<VaultRecord> {
  assertWritable()
  const key = getVaultKey()
  if (!key) throw new Error('LOCKED')
  const path = recordPath(record.id)
  const encrypted = await seal(key, path, utf8(JSON.stringify(record)))
  await setBlob(path, encrypted)
  const snapshot = await getMeta<Snapshot>('syncSnapshot')
  await addOutbox({
    id: crypto.randomUUID(),
    path,
    type: 'put',
    baseSha: baseSha ?? snapshot?.files.get(path),
    data: encrypted,
    createdAt: Date.now(),
  })
  requestSync()
  return record
}

export async function get<T extends VaultRecord = VaultRecord>(id: string): Promise<T | undefined> {
  const key = getVaultKey()
  if (!key) throw new Error('LOCKED')
  const path = recordPath(id)
  const encrypted = await getBlob(path)
  if (!encrypted) return undefined
  const plain = await open(key, path, new Uint8Array(encrypted))
  return JSON.parse(fromUtf8(plain)) as T
}

export async function list<T extends VaultRecord = VaultRecord>(ids: string[]): Promise<T[]> {
  const records: T[] = []
  for (const id of ids) {
    const record = await get<T>(id)
    if (record) records.push(record)
  }
  return records
}

export async function remove(id: string, baseSha?: string): Promise<void> {
  assertWritable()
  const path = recordPath(id)
  const snapshot = await getMeta<Snapshot>('syncSnapshot')
  await deleteBlob(path)
  await addOutbox({
    id: crypto.randomUUID(),
    path,
    type: 'delete',
    baseSha: baseSha ?? snapshot?.files.get(path),
    createdAt: Date.now(),
  })
  requestSync()
}
