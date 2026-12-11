import type { DocumentRecord } from '../../core/types'

export interface ConfirmedLabRow {
  documentId: string
  documentTitle: string
  date: string
  test: string
  value: string
  unit: string
  range: string
}

export interface LabSeries {
  key: string
  test: string
  unit: string
  rows: ConfirmedLabRow[]
}

export function confirmedLabRows(documents: DocumentRecord[], personId?: string): ConfirmedLabRow[] {
  return documents
    .filter((document) =>
      document.status === 'filed' &&
      document.docType === 'lab_report' &&
      (!personId || document.personId === personId),
    )
    .flatMap((document) => (document.extraction?.labs ?? []).map((lab) => ({
      documentId: document.id,
      documentTitle: document.title,
      date: document.date ?? document.extraction?.date ?? '',
      test: lab.test,
      value: lab.value,
      unit: lab.unit,
      range: lab.range,
    })))
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function groupLabSeries(rows: ConfirmedLabRow[]): LabSeries[] {
  const groups = new Map<string, LabSeries>()
  for (const row of rows) {
    const key = `${row.test}\u0000${row.unit}`
    const group = groups.get(key) ?? { key, test: row.test, unit: row.unit, rows: [] }
    group.rows.push(row)
    groups.set(key, group)
  }
  return [...groups.values()]
}
