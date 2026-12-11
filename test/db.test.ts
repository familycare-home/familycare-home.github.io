import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import {
  clearOutbox,
  getBlob,
  getDevice,
  getMeta,
  listOutbox,
  setBlob,
  setDevice,
  setMeta,
  persistStorage,
  addOutbox,
  clearDevice,
} from '../src/store/db'

beforeEach(async () => {
  await clearDevice()
  await clearOutbox()
})

describe('device store', () => {
  test('stores and clears the locked box', async () => {
    await setDevice({ v: 1, kdf: 'PBKDF2-SHA256' })
    expect(await getDevice()).toEqual({ v: 1, kdf: 'PBKDF2-SHA256' })
    await clearDevice()
    expect(await getDevice()).toBeUndefined()
  })

  test('stores encrypted cache blobs without plain text keys', async () => {
    const encrypted = new Uint8Array([1, 2, 3, 4])
    await setBlob('data/r/record.enc', encrypted)
    expect(await getBlob('data/r/record.enc')).toEqual(encrypted)
  })

  test('stores outbox entries and metadata', async () => {
    await addOutbox({
      id: 'one',
      path: 'data/r/one.enc',
      type: 'put',
      baseSha: 'abc',
      data: new Uint8Array([9]),
      createdAt: 1,
    })
    expect(await listOutbox()).toHaveLength(1)
    await setMeta('snapshot', { commit: 'c1' })
    expect(await getMeta('snapshot')).toEqual({ commit: 'c1' })
  })

  test('requests storage persistence when supported', async () => {
    vi.stubGlobal('navigator', {
      storage: { persist: vi.fn().mockResolvedValue(true) },
    })
    await expect(persistStorage()).resolves.toBe(true)
  })
})
