import { describe, expect, test } from 'vitest'
import type { PersonRecord, PolicyRecord } from '../src/core/types'
import { buildCoverageRows } from '../src/features/insurance/coverage'

const people: PersonRecord[] = [
  {
    id: 'person-1',
    kind: 'person',
    updatedAt: '2026-01-01T00:00:00.000Z',
    updatedBy: 'test',
    fullName: 'Asha Sharma',
    aliases: [],
    relation: 'Parent',
    allergies: [],
    conditions: [],
    emergencyContacts: [],
  },
  {
    id: 'person-2',
    kind: 'person',
    updatedAt: '2026-01-01T00:00:00.000Z',
    updatedBy: 'test',
    fullName: 'Ramesh Sharma',
    aliases: [],
    relation: 'Child',
    allergies: [],
    conditions: [],
    emergencyContacts: [],
  },
]

function policy(id: string, type: PolicyRecord['policyType'], coveredIds: string[]): PolicyRecord {
  return {
    id,
    kind: 'policy',
    updatedAt: '2026-01-01T00:00:00.000Z',
    updatedBy: 'test',
    insurer: 'Synthetic Health',
    planName: id,
    policyNumber: `TEST-${id}`,
    policyType: type,
    holderId: 'person-1',
    coveredIds,
    sumInsured: 500000,
    startDate: '2026-01-01',
    endDate: '2027-01-01',
    waitingPeriods: [],
    documentIds: [],
  }
}

describe('insurance coverage matrix', () => {
  test('shows each policy amount for covered people without summing a floater per person', () => {
    const rows = buildCoverageRows(people, [
      policy('floater', 'floater', ['person-1', 'person-2']),
      policy('individual', 'individual', ['person-1']),
    ])
    expect(rows.map((row) => ({
      personId: row.personId,
      policyAmounts: row.policies.map(({ id, sumInsured }) => ({ id, sumInsured })),
    }))).toEqual([
      {
        personId: 'person-1',
        policyAmounts: [{ id: 'floater', sumInsured: 500000 }, { id: 'individual', sumInsured: 500000 }],
      },
      {
        personId: 'person-2',
        policyAmounts: [{ id: 'floater', sumInsured: 500000 }],
      },
    ])
    expect(rows.every((row) => !('total' in row))).toBe(true)
  })
})
