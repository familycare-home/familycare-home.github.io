import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

export interface OutboxEntry {
  id: string
  path: string
  type: 'put' | 'delete'
  baseSha?: string
  data?: Uint8Array
  createdAt: number
}

interface FamilyCareDB extends DBSchema {
  device: { key: string; value: unknown }
  blobs: { key: string; value: Uint8Array }
  outbox: { key: string; value: OutboxEntry }
  meta: { key: string; value: unknown }
}

let databasePromise: Promise<IDBPDatabase<FamilyCareDB>> | null = null

export function db() {
  if (!databasePromise) {
    databasePromise = openDB<FamilyCareDB>('familycare', 1, {
      upgrade(database) {
        database.createObjectStore('device')
        database.createObjectStore('blobs')
        database.createObjectStore('outbox', { keyPath: 'id' })
        database.createObjectStore('meta')
      },
    })
  }
  return databasePromise
}

export async function persistStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  return navigator.storage.persist()
}

export async function getDevice<T = unknown>(): Promise<T | undefined> {
  return (await db()).get('device', 'lockedBox') as Promise<T | undefined>
}

export async function setDevice(value: unknown): Promise<void> {
  await (await db()).put('device', value, 'lockedBox')
}

export async function clearDevice(): Promise<void> {
  await (await db()).delete('device', 'lockedBox')
}

export async function getBlob(path: string): Promise<Uint8Array | undefined> {
  return (await db()).get('blobs', path)
}

export async function setBlob(path: string, value: Uint8Array): Promise<void> {
  await (await db()).put('blobs', value, path)
}

export async function deleteBlob(path: string): Promise<void> {
  await (await db()).delete('blobs', path)
}

export async function listBlobPaths(): Promise<string[]> {
  return (await db()).getAllKeys('blobs')
}

export async function listOutbox(): Promise<OutboxEntry[]> {
  return (await db()).getAll('outbox')
}

export async function addOutbox(entry: OutboxEntry): Promise<void> {
  await (await db()).put('outbox', entry)
}

export async function deleteOutbox(id: string): Promise<void> {
  await (await db()).delete('outbox', id)
}

export async function clearOutbox(): Promise<void> {
  await (await db()).clear('outbox')
}

export async function getMeta<T = unknown>(key: string): Promise<T | undefined> {
  return (await db()).get('meta', key) as Promise<T | undefined>
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await (await db()).put('meta', value, key)
}

export async function estimateStorage(): Promise<{ usage: number; quota: number }> {
  if (!navigator.storage?.estimate) return { usage: 0, quota: 0 }
  const estimate = await navigator.storage.estimate()
  return { usage: estimate.usage ?? 0, quota: estimate.quota ?? 0 }
}
