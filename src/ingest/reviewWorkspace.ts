import type { DocumentRecord, PersonRecord, VaultRecord } from '../core/types'
import { get, list, put } from '../store/repo'
import { listBlobPaths } from '../store/db'
import { guessPerson } from './classify'
import type { BatchFile } from './batch'
import { findNewPersonCandidates, type NewPersonCandidate } from './newPerson'

export interface ReviewWorkspace {
  people: PersonRecord[]
  documents: DocumentRecord[]
  candidates: NewPersonCandidate[]
  batchFiles: BatchFile[]
}

export function prepareReviewWorkspace(
  records: VaultRecord[],
): ReviewWorkspace {
  const people = records.filter((record): record is PersonRecord =>
    record.kind === 'person' && !record.deleted,
  )
  const documents = records.filter((record): record is DocumentRecord =>
    record.kind === 'document' && !record.deleted && record.status === 'needs_review',
  )
  const names = people.flatMap((person) => [person.fullName, ...person.aliases])
  const candidatesByName = new Map<string, NewPersonCandidate>()

  for (const document of documents) {
    for (const candidate of findNewPersonCandidates(document.text, names, document.id)) {
      const key = candidate.name.toLowerCase()
      const existing = candidatesByName.get(key)
      if (existing) {
        if (!existing.fileIds.includes(document.id)) existing.fileIds.push(document.id)
        existing.dob ??= candidate.dob
        existing.sex ??= candidate.sex
      } else {
        candidatesByName.set(key, candidate)
      }
    }
  }

  const candidates = [...candidatesByName.values()]
  const candidateCountByFile = new Map<string, number>()
  for (const candidate of candidates) {
    for (const fileId of candidate.fileIds) {
      candidateCountByFile.set(fileId, (candidateCountByFile.get(fileId) ?? 0) + 1)
    }
  }
  for (const candidate of candidates) {
    const sharedFileIds = candidate.fileIds.filter((fileId) => candidateCountByFile.get(fileId) !== 1)
    candidate.fileIds = candidate.fileIds.filter((fileId) => candidateCountByFile.get(fileId) === 1)
    if (sharedFileIds.length) candidate.sharedFileIds = sharedFileIds
  }
  candidates.sort((a, b) =>
    Number(!!b.dob) - Number(!!a.dob) || a.name.localeCompare(b.name),
  )

  const batchFiles = documents.map((document): BatchFile => {
    const match = guessPerson(document.text, people)
    const person = people.find((item) => item.id === match.value)
    return {
      id: document.id,
      name: document.file.name,
      personId: person && match.confidence >= 0.8 ? person.id : null,
      personName: person && match.confidence >= 0.8 ? person.fullName : null,
      confidence: person ? match.confidence : 0,
    }
  })

  return {
    people,
    documents,
    candidates,
    batchFiles,
  }
}

export async function loadReviewWorkspace(): Promise<ReviewWorkspace> {
  const paths = await listBlobPaths()
  const ids = paths
    .filter((path) => path.startsWith('data/r/') && path.endsWith('.enc'))
    .map((path) => path.slice('data/r/'.length, -'.enc'.length))
  const records = await list<VaultRecord>(ids)
  return prepareReviewWorkspace(records)
}

export async function fileDocumentsToPerson(
  fileIds: string[],
  personId: string,
): Promise<void> {
  for (const id of fileIds) {
    const document = await get<DocumentRecord>(id)
    if (document?.kind !== 'document') {
      throw new Error('An upload record is missing; no files were filed.')
    }
    await put({ ...document, personId, status: 'filed' })
  }
}

export async function confirmBatchGroup(files: BatchFile[]): Promise<void> {
  const personId = files[0]?.personId
  if (!personId || files.some((file) =>
    file.personId !== personId || file.confidence < 0.8,
  )) {
    throw new Error('This group needs review before it can be filed.')
  }
  await fileDocumentsToPerson(files.map((file) => file.id), personId)
}
