import { describe, expect, test } from 'vitest'
import type { DocumentRecord, PersonRecord } from '../src/core/types'
import { prepareReviewWorkspace } from '../src/ingest/reviewWorkspace'

const person: PersonRecord = {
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
}

function document(id: string, text: string): DocumentRecord {
  return {
    id,
    kind: 'document',
    updatedAt: '2026-01-01T00:00:00.000Z',
    updatedBy: 'test',
    personId: null,
    docType: 'other',
    date: null,
    title: `${id}.txt`,
    tags: [],
    file: { path: `data/f/${id}.enc`, name: `${id}.txt`, mime: 'text/plain', size: 12, sha256: id },
    text,
    status: 'needs_review',
  }
}

describe('review workspace', () => {
  test('groups unknown labelled people, excludes known people and doctor names, and identifies known batch matches', () => {
    const workspace = prepareReviewWorkspace([
      person,
      document('new-1', 'Patient: Nisha Patel\nDOB: 2001-02-03 Sex: Female'),
      document('new-2', 'Insured: Nisha Patel'),
      document('known', 'Patient: Asha Sharma\nReport Date: 2026-01-12'),
      document('doctor', 'Doctor: Dr. Rohan Mehta'),
    ])

    expect(workspace.candidates).toEqual([
      {
        name: 'Nisha Patel',
        dob: '2001-02-03',
        sex: 'F',
        fileIds: ['new-1', 'new-2'],
        confidence: 0.9,
      },
    ])
    expect(workspace.batchFiles.find((file) => file.id === 'known')).toMatchObject({
      personId: 'person-1',
      personName: 'Asha Sharma',
      confidence: 0.85,
    })
  })

  test('does not assign a single DOB or sex to multiple listed policy members', () => {
    const { candidates } = prepareReviewWorkspace([
      document('policy', 'Insured members: Nisha Patel and Rohan Patel\nDOB: 2001-02-03 Sex: Female'),
    ])
    expect(candidates.map(({ name, dob, sex }) => ({ name, dob, sex }))).toEqual([
      { name: 'Nisha Patel', dob: undefined, sex: undefined },
      { name: 'Rohan Patel', dob: undefined, sex: undefined },
    ])
    expect(candidates.every((candidate) =>
      candidate.fileIds.length === 0 && candidate.sharedFileIds?.includes('policy'),
    )).toBe(true)
  })

  test('recognizes a saved alias as the existing person', () => {
    const aliased = { ...person, aliases: ['Nisha Patel'] }
    const workspace = prepareReviewWorkspace([
      aliased,
      document('alias-file', 'Patient: Nisha Patel'),
    ])
    expect(workspace.candidates).toEqual([])
    expect(workspace.batchFiles[0]).toMatchObject({
      personId: 'person-1',
      personName: 'Asha Sharma',
      confidence: 0.85,
    })
  })

  test('keeps the available DOB and sex when a same-name file is encountered first', () => {
    const workspace = prepareReviewWorkspace([
      document('without-details', 'Patient: Nisha Patel'),
      document('with-details', 'Patient: Nisha Patel\nDOB: 2001-02-03 Sex: Female'),
    ])
    expect(workspace.candidates[0]).toMatchObject({
      name: 'Nisha Patel',
      dob: '2001-02-03',
      sex: 'F',
      fileIds: ['without-details', 'with-details'],
    })
  })
})
