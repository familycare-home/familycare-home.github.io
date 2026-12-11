import { describe, expect, test } from 'vitest'
import { createCalendar } from '../src/core/calendar'
import { financialYear } from '../src/core/health'
import { tokenNeedsWarning } from '../src/core/token'

describe('P17-P18 helpers', () => {
  test('creates private general calendar events', () => {
    const calendar = createCalendar([{ uid: 'renewal', date: '2027-01-26', title: 'Renewal', remindDaysBefore: 45 }])
    expect(calendar).toContain('BEGIN:VCALENDAR')
    expect(calendar).toContain('SUMMARY:Renewal')
    expect(calendar).not.toContain('policy-number')
  })

  test('uses April-March financial year boundaries', () => {
    expect(financialYear('2026-03-31')).toBe('2025-2026')
    expect(financialYear('2026-04-01')).toBe('2026-2027')
  })

  test('warns 30 days before token expiry', () => {
    expect(tokenNeedsWarning('2027-01-10', '2026-12-11')).toBe(true)
    expect(tokenNeedsWarning('2027-02-15', '2026-12-11')).toBe(false)
  })
})
