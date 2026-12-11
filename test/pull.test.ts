import 'fake-indexeddb/auto'
import { describe, expect, test } from 'vitest'
import { pull } from '../src/store/pull'
import type { Snapshot } from '../src/store/sync'

function makeSnapshot(files: [string, string][]): Snapshot {
  return { commit: 'c1', tree: 't1', files: new Map(files) }
}

describe('pull snapshot', () => {
  test('downloads changed data/r blobs and skips unchanged on second pull', async () => {
    let count = 0
    const store = {
      snapshot: async () => makeSnapshot([['data/r/one.enc', 'sha1'], ['README.md', 'readme']]),
      readBlob: async () => { count++; return new Uint8Array([1, 2, 3]) },
    }
    const first = await pull(store)
    expect(first.downloaded).toBe(1)
    expect(count).toBe(1)
    const second = await pull(store, first.snapshot)
    expect(second.downloaded).toBe(0)
    expect(count).toBe(1)
  })

  test('removes deleted record blobs from cache', async () => {
    const previous = makeSnapshot([['data/r/deleted.enc', 'sha0']])
    const store = {
      snapshot: async () => makeSnapshot([]),
      readBlob: async () => new Uint8Array(),
    }
    await expect(pull(store, previous)).resolves.toMatchObject({ downloaded: 0 })
  })
})
