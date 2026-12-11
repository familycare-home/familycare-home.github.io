import { describe, expect, test } from 'vitest'
import { groupBatchFiles } from '../src/ingest/batch'

describe('batch grouping', () => {
  test('groups files by person and confirms high-confidence groups', () => {
    const groups = groupBatchFiles([
      { id: '1', name: 'lab.pdf', personId: 'person-1', personName: 'Ramesh Kumar Sharma', confidence: 0.9 },
      { id: '2', name: 'bill.pdf', personId: 'person-1', personName: 'Ramesh Kumar Sharma', confidence: 0.85 },
      { id: '3', name: 'unknown.pdf', personName: null, confidence: 0.2 },
    ])
    expect(groups.find((group) => group.personName === 'Ramesh Kumar Sharma')?.highConfidence).toBe(true)
    expect(groups.find((group) => group.personName === 'Uncertain')?.highConfidence).toBe(false)
  })

  test('does not confirm a high-confidence name match without a person id', () => {
    const [group] = groupBatchFiles([
      { id: '1', name: 'lab.pdf', personName: 'Ramesh Kumar Sharma', confidence: 0.9 },
    ])
    expect(group?.highConfidence).toBe(false)
  })
})
