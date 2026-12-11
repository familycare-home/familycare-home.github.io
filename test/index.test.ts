import { describe, expect, test } from 'vitest'
import { RecordIndex } from '../src/store/index'
import type { PersonRecord } from '../src/core/types'

describe('record index', () => {
  test('searches 500 records in under 2 seconds', () => {
    const records: PersonRecord[] = Array.from({ length: 500 }, (_, i) => ({
      id: `p${i}`, kind: 'person', updatedAt: '2026-12-11', updatedBy: 'device',
      fullName: i === 499 ? 'Ramesh Kumar Sharma' : `Person ${i}`,
      aliases: [], relation: 'Family', allergies: [], conditions: [], emergencyContacts: [],
    }))
    const start = performance.now()
    const index = new RecordIndex(records)
    expect(index.search('Ramesh').map((record) => record.id)).toEqual(['p499'])
    expect(performance.now() - start).toBeLessThan(2000)
  })
})
