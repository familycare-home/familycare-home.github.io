import type { Base } from '../core/types'

export function recycle(record: Base): Base {
  return { ...record, deleted: true }
}

export function restore(record: Base): Base {
  const restored = { ...record }
  delete restored.deleted
  return restored
}
