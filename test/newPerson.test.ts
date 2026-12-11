import { describe, expect, test } from 'vitest'
import { findNewPersonCandidates } from '../src/ingest/newPerson'

describe('new person candidates', () => {
  test('finds labelled patient and never doctor names', () => {
    const result = findNewPersonCandidates(
      'Patient: Ramesh Kumar Sharma DOB: 1962-03-04 Sex: Male Dr. Sunita Sharma',
      ['Sunita Sharma'],
      'file-1',
    )
    expect(result).toEqual([
      { name: 'Ramesh Kumar Sharma', dob: '1962-03-04', sex: 'M', fileIds: ['file-1'], confidence: 0.9 },
    ])
  })

  test('groups files with the same new name', () => {
    const first = findNewPersonCandidates('Insured: Ramesh Kumar Sharma', [], 'file-1')
    const second = findNewPersonCandidates('Insured: Ramesh Kumar Sharma', [], 'file-2')
    expect([...first[0]!.fileIds, ...second[0]!.fileIds]).toEqual(['file-1', 'file-2'])
  })

  test('does not turn a doctor-labelled patient name into a new profile', () => {
    expect(findNewPersonCandidates('Patient: Dr. Rohan Mehta', [], 'file-3')).toEqual([])
  })
})
