import { describe, expect, test } from 'vitest'
import { classifyIngest } from '../src/ingest/pipeline'
import type { Person } from '../src/ingest/classify'

describe('ingest pipeline', () => {
  test('classifies a lab report and leaves review required', () => {
    const people: Person[] = [{ id: 'p1', fullName: 'Ramesh Kumar Sharma', aliases: ['R K Sharma'], dob: '1962-03-04' }]
    const result = classifyIngest('Ramesh Kumar Sharma HbA1c 6.1 Reference Range 4-6', people, '2026-12-11')
    expect(result.personId).toBe('p1')
    expect(result.type).toBe('lab_report')
    expect(result.status).toBe('needs_review')
  })
})
