import type { Snapshot, Change } from './sync'
import { deleteOutbox, listOutbox } from './db'

export interface PushStore {
  commit(base: Snapshot, changes: Change[]): Promise<Snapshot>
}

export async function pushOutbox(store: PushStore, base: Snapshot): Promise<Snapshot> {
  const queued = await listOutbox()
  if (queued.length === 0) return base

  const latestByPath = new Map<string, (typeof queued)[number]>()
  for (const entry of queued.sort((a, b) => a.createdAt - b.createdAt)) {
    const previous = latestByPath.get(entry.path)
    latestByPath.set(entry.path, {
      ...entry,
      baseSha: previous?.baseSha ?? entry.baseSha,
    })
  }
  const entries = [...latestByPath.values()]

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
  for (const entry of queued) await deleteOutbox(entry.id)
  return next
}
