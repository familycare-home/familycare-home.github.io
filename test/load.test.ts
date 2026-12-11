import { describe, expect, test } from 'vitest'
import { RecordIndex } from '../src/store/index'
import type { PersonRecord } from '../src/core/types'

describe('large record load', () => {
  test('builds and searches 2000 records quickly', () => {
    const records: PersonRecord[] = Array.from({ length: 2000 }, (_, i) => ({
      id: `p${i}`, kind: 'person', updatedAt: '2026-12-11', updatedBy: 'device',
      fullName: i === 1999 ? 'Ramesh Kumar Sharma' : `Person ${i}`,
      aliases: [], relation: 'Family', allergies: [], conditions: [], emergencyContacts: [],
    }))
    const start = performance.now()
    const index = new RecordIndex(records)
    expect(index.search('Ramesh')).toHaveLength(1)
    expect(performance.now() - start).toBeLessThan(2000)
  })
})
