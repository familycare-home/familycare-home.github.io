import { describe, expect, test } from 'vitest'
import { recycle, restore } from '../src/store/recycle'

describe('recycle bin', () => {
  test('deletes and restores without permanent removal', () => {
    const record = { id: 'p1', kind: 'person', updatedAt: '2026-12-11', updatedBy: 'device' }
    expect(recycle(record).deleted).toBe(true)
    expect(restore(recycle(record)).deleted).toBeUndefined()
  })
})
