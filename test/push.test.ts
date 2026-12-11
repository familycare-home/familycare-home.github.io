import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { pushOutbox } from '../src/store/push'
import { clearOutbox, addOutbox, listOutbox } from '../src/store/db'
import type { Snapshot } from '../src/store/sync'

const base: Snapshot = { commit: 'c1', tree: 't1', files: new Map() }

describe('push outbox', () => {
  beforeEach(async () => clearOutbox())

  test('clears entries after successful commit', async () => {
    await addOutbox({ id: 'one', path: 'data/r/one.enc', type: 'put', data: new Uint8Array([1]), createdAt: 1 })
    const store = { commit: vi.fn(async () => ({ ...base, commit: 'c2' })) }
    await pushOutbox(store, base)
    expect(store.commit).toHaveBeenCalledOnce()
    expect(await listOutbox()).toHaveLength(0)
  })

  test('keeps entries after failed commit', async () => {
    await addOutbox({ id: 'two', path: 'data/r/two.enc', type: 'put', data: new Uint8Array([2]), createdAt: 1 })
    const store = { commit: vi.fn(async () => { throw new Error('failure') }) }
    await expect(pushOutbox(store, base)).rejects.toThrow('failure')
    expect(await listOutbox()).toHaveLength(1)
  })
})
