import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { DocumentRecord, PersonRecord, VaultRecord } from '../../core/types'
import { get } from '../../store/repo'
import { listBlobPaths } from '../../store/db'
import { Card } from '../../ui/Card'
import { filterTimeline } from './timeline'
import type { DocType } from '../../ingest/classify'
import { getSecrets } from '../../store/session'

export function PersonPage() {
  const { id } = useParams()
  const [person, setPerson] = useState<PersonRecord>()
  const [documents, setDocuments] = useState<DocumentRecord[]>([])
  const [message, setMessage] = useState('')
  const [query, setQuery] = useState('')
  const [docType, setDocType] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  useEffect(() => {
    if (!id) return
    let active = true
    void (async () => {
      const currentPerson = await get<PersonRecord>(id)
      if (!currentPerson || currentPerson.kind !== 'person' || currentPerson.deleted) {
        throw new Error('This family profile could not be found.')
      }
      const paths = await listBlobPaths()
      const ids = paths
        .filter((path) => path.startsWith('data/r/') && path.endsWith('.enc'))
        .map((path) => path.slice('data/r/'.length, -'.enc'.length))
      const records = await Promise.all(ids.map((recordId) => get<VaultRecord>(recordId)))
      if (!active) return
      setPerson(currentPerson)
      setDocuments(records.filter((record): record is DocumentRecord =>
        record?.kind === 'document' && !record.deleted && record.personId === id,
      ))
    })().catch((error: unknown) => {
      if (active) setMessage(error instanceof Error ? error.message : 'Could not load this family profile.')
    })
    return () => { active = false }
  }, [id])

  const timeline = useMemo(() => filterTimeline(documents, { query, docType, from, to }), [documents, query, docType, from, to])

  if (message) return <p role="alert">{message}</p>
  if (!person) return <p role="status">Loading person...</p>
  return (
    <section className="space-y-4">
      <Card className="emergency-card">
        <h1 className="text-2xl font-semibold">{person.fullName}</h1>
        <p className="text-muted">{person.relation}</p>
        {person.dob && <p>Date of birth: {person.dob}</p>}
        {person.bloodGroup && <p>Blood group: {person.bloodGroup}</p>}
        <p>Allergies: {person.allergies.length ? person.allergies.join(', ') : 'None recorded'}</p>
        <p>Conditions: {person.conditions.filter((condition) => condition.active).map((condition) => condition.name).join(', ') || 'None recorded'}</p>
        {person.emergencyContacts.map((contact) => <p key={`${contact.name}-${contact.phone}`}>Emergency contact: {contact.name} — {contact.phone}</p>)}
        <div className="no-print mt-3 flex gap-2">
          {getSecrets()?.role === 'editor' && <Link className="inline-flex min-h-touch items-center underline" to={`/person/${person.id}/edit`}>Edit profile</Link>}
          <button type="button" onClick={() => window.print()} className="min-h-touch underline">Print emergency card</button>
        </div>
        <div className="print-checklist mt-3 border-t border-border pt-3">
          <h2 className="font-semibold">Bring to an emergency visit</h2>
          <ul className="list-disc pl-5">
            <li>Current medication list</li>
            <li>Allergy and condition details</li>
            <li>Insurance policy and emergency contact</li>
            <li>Recent reports and discharge summaries</li>
          </ul>
        </div>
      </Card>
      <Card className="no-print space-y-3">
        <h2 className="text-lg font-semibold">Timeline</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1"><span>Search title, text, provider</span><input aria-label="Search timeline" value={query} onChange={(event) => setQuery(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
          <label className="space-y-1"><span>Document type</span><select aria-label="Filter document type" value={docType} onChange={(event) => setDocType(event.target.value)} className="min-h-touch w-full rounded-lg border px-3"><option value="">All types</option>{(['lab_report', 'prescription', 'discharge_summary', 'imaging', 'vaccination', 'insurance_policy', 'bill', 'other'] satisfies DocType[]).map((type) => <option key={type} value={type}>{type.replaceAll('_', ' ')}</option>)}</select></label>
          <label className="space-y-1"><span>From date</span><input aria-label="Timeline from date" type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
          <label className="space-y-1"><span>To date</span><input aria-label="Timeline to date" type="date" value={to} onChange={(event) => setTo(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
        </div>
        {timeline.length
          ? <ol className="space-y-3">{timeline.map((document) => <li key={document.id} className="border-t border-border pt-3"><h3 className="font-semibold">{document.title}</h3><p>{document.date ?? 'Date not recorded'} · {document.docType.replaceAll('_', ' ')}</p>{document.provider && <p>Provider: {document.provider}</p>}<p className="whitespace-pre-wrap text-sm">{document.text}</p></li>)}</ol>
          : <p className="text-muted">No filed records match these filters.</p>}
      </Card>
    </section>
  )
}
