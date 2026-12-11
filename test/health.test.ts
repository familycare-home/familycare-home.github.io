import { describe, expect, test } from 'vitest'
import { renewalStatus, type PolicyRecord } from '../src/core/types'

describe('health and insurance boundaries', () => {
  test('renewal statuses are textual boundaries', () => {
    const today = '2026-12-11'
    expect(renewalStatus({ endDate: '2026-12-10' } as PolicyRecord, today)).toBe('expired')
    expect(renewalStatus({ endDate: '2027-01-25' } as PolicyRecord, today)).toBe('due_soon')
    expect(renewalStatus({ endDate: '2027-01-26' } as PolicyRecord, today)).toBe('active')
  })
})
