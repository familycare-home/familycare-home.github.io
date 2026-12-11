import { describe, expect, test } from 'vitest'
import type { PolicyRecord } from '../src/core/types'
import { getPolicyReminders, policyReminderCalendar } from '../src/features/insurance/reminders'

const policy: PolicyRecord = {
  id: 'opaque-policy-id',
  kind: 'policy',
  updatedAt: '2026-12-11T00:00:00.000Z',
  updatedBy: 'device',
  insurer: 'Sensitive Insurer',
  planName: 'Sensitive Plan',
  policyNumber: 'PRIVATE-POLICY-123',
  policyType: 'individual',
  holderId: 'person-1',
  coveredIds: ['person-1'],
  sumInsured: 500000,
  startDate: '2026-01-01',
  endDate: '2027-01-20',
  premium: 20000,
  premiumDueDate: '2027-01-10',
  waitingPeriods: [],
  documentIds: [],
}

describe('insurance reminders', () => {
  test('shows upcoming renewal and premium dates only within the reminder window', () => {
    expect(getPolicyReminders([policy], '2026-12-11')).toEqual([
      { policyId: policy.id, insurer: policy.insurer, planName: policy.planName, kind: 'Premium', date: '2027-01-10' },
      { policyId: policy.id, insurer: policy.insurer, planName: policy.planName, kind: 'Renewal', date: '2027-01-20' },
    ])
    expect(getPolicyReminders([policy], '2027-01-06', 5)).toEqual([
      { policyId: policy.id, insurer: policy.insurer, planName: policy.planName, kind: 'Premium', date: '2027-01-10' },
    ])
  })

  test('exports generic calendar reminders without policy numbers or names', () => {
    const events = getPolicyReminders([policy], '2026-12-11')
    const calendar = policyReminderCalendar(events, '2026-12-11')
    expect(calendar).toContain('SUMMARY:Premium payment reminder')
    expect(calendar).toContain('SUMMARY:Policy renewal reminder')
    expect(calendar).toContain('BEGIN:VALARM')
    expect(calendar).not.toContain(policy.policyNumber)
    expect(calendar).not.toContain(policy.insurer)
    expect(calendar).not.toContain(policy.planName)
  })
})
