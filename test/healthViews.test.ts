import { describe, expect, test } from 'vitest'
import type { DocumentRecord } from '../src/core/types'
import { confirmedLabRows, groupLabSeries } from '../src/features/health/labs'
import { filterTimeline } from '../src/features/person/timeline'

function document(overrides: Partial<DocumentRecord> = {}): DocumentRecord {
  return {
    id: 'report',
    kind: 'document',
    updatedAt: '2026-01-01T00:00:00.000Z',
    updatedBy: 'test',
    personId: 'person-1',
    docType: 'lab_report',
    date: '2026-01-01',
    title: 'Blood report',
    provider: 'City Lab',
    tags: [],
    file: { path: 'data/f/report.enc', name: 'report.txt', mime: 'text/plain', size: 12, sha256: 'report' },
    text: 'HbA1c 6.1',
    status: 'filed',
    ...overrides,
  }
}

describe('health views', () => {
  test('timeline searches title, provider, and text, applies filters, and excludes unfiled records', () => {
    const records = [
      document(),
      document({ id: 'pending', status: 'needs_review', title: 'Pending report' }),
      document({ id: 'other-person', personId: 'person-2', title: 'Other report', provider: 'Other Lab', text: 'Different results' }),
      document({ id: 'older', date: '2025-01-01', title: 'Older report', docType: 'bill', text: 'Invoice paid' }),
    ]
    expect(filterTimeline(records, { query: 'city lab', docType: 'lab_report', from: '', to: '' }).map(({ id }) => id)).toEqual(['report'])
    expect(filterTimeline(records, { query: '6.1', docType: '', from: '', to: '' }).map(({ id }) => id)).toEqual(['report'])
    expect(filterTimeline(records, { query: '', docType: 'bill', from: '2025-01-01', to: '2025-12-31' }).map(({ id }) => id)).toEqual(['older'])
  })

  test('uses only confirmed labs and keeps series separate by exact unit', () => {
    const confirmed = document({
      extraction: {
        docType: 'lab_report',
        date: '2026-01-01',
        title: 'Report',
        provider: null,
        medicines: [],
        labs: [
          { test: 'Glucose', value: '90', unit: 'mg/dL', range: '70-100' },
          { test: 'Glucose', value: '5.0', unit: 'mmol/L', range: '3.9-5.6' },
        ],
      },
    })
    const pending = document({ id: 'pending', status: 'needs_review', extraction: confirmed.extraction })
    const rows = confirmedLabRows([confirmed, pending], 'person-1')
    expect(rows).toHaveLength(2)
    expect(groupLabSeries(rows).map(({ unit }) => unit)).toEqual(['mg/dL', 'mmol/L'])
    expect(confirmedLabRows([confirmed], 'person-2')).toEqual([])
  })
})
