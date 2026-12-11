import type { DocumentRecord } from '../../core/types'

export interface TimelineFilters {
  query: string
  docType: string
  from: string
  to: string
}

export function filterTimeline(
  documents: DocumentRecord[],
  filters: TimelineFilters,
): DocumentRecord[] {
  const query = filters.query.trim().toLocaleLowerCase()
  return documents
    .filter((document) => document.status === 'filed')
    .filter((document) => !filters.docType || document.docType === filters.docType)
    .filter((document) => !filters.from || (document.date ?? '') >= filters.from)
    .filter((document) => !filters.to || (document.date ?? '') <= filters.to)
    .filter((document) => !query || [
      document.title,
      document.text,
      document.provider ?? '',
    ].some((value) => value.toLocaleLowerCase().includes(query)))
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || a.title.localeCompare(b.title))
}
