import { describe, expect, test } from 'vitest'
import { daysUntil, renewalStatus, type PersonRecord } from '../src/core/types'

describe('vault types', () => {
  test('builds typed people and renewal statuses', () => {
    const person: PersonRecord = {
      id: 'p1', kind: 'person', updatedAt: '2026-12-11', updatedBy: 'device',
      fullName: 'Ramesh Kumar Sharma', aliases: ['R K Sharma'], dob: '1962-03-04',
      relation: 'Father', allergies: [], conditions: [], emergencyContacts: [],
    }
    expect(person.fullName).toBe('Ramesh Kumar Sharma')
    expect(daysUntil('2027-01-26', '2026-12-11')).toBe(46)
    expect(renewalStatus({ endDate: '2027-01-26' }, '2026-12-11')).toBe('active')
  })
})
