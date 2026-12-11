import type { Snapshot } from './sync'
import { deleteBlob, setBlob } from './db'

export interface PullStore {
  snapshot(): Promise<Snapshot>
  readBlob(sha: string): Promise<Uint8Array>
}

export async function pull(store: PullStore, previous?: Snapshot): Promise<{ snapshot: Snapshot; downloaded: number }> {
  const next = await store.snapshot()
  let downloaded = 0

  for (const [path, sha] of next.files) {
    if (!path.startsWith('data/r/')) continue
    if (previous?.files.get(path) === sha) continue
    const data = await store.readBlob(sha)
    await setBlob(path, new Uint8Array(data))
    downloaded++
  }

  if (previous) {
    for (const path of previous.files.keys()) {
      if (path.startsWith('data/r/') && !next.files.has(path)) {
        await deleteBlob(path)
      }
    }
  }
  return { snapshot: next, downloaded }
}
