import type { Snapshot, Change } from './sync'
import { deleteOutbox, listOutbox } from './db'

export interface PushStore {
  commit(base: Snapshot, changes: Change[]): Promise<Snapshot>
}

export async function pushOutbox(store: PushStore, base: Snapshot): Promise<Snapshot> {
  const entries = await listOutbox()
  if (entries.length === 0) return base

  const files = new Map(base.files)
  for (const entry of entries) {
    if (entry.baseSha) files.set(entry.path, entry.baseSha)
    else files.delete(entry.path)
  }
  const editBase: Snapshot = { commit: base.commit, tree: base.tree, files }
  const changes: Change[] = entries.map((entry) => ({
    path: entry.path,
    data: entry.type === 'delete' ? null : new Uint8Array(entry.data ?? []),
  }))
  const next = await store.commit(editBase, changes)
  for (const entry of entries) await deleteOutbox(entry.id)
  return next
}
