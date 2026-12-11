import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { DocumentRecord, PersonRecord, PolicyRecord } from '../../core/types'
import { get } from '../../store/repo'

export function PolicyDetailScreen() {
  const { id = '' } = useParams()
  const [policy, setPolicy] = useState<PolicyRecord>()
  const [holder, setHolder] = useState<PersonRecord>()
  const [coveredPeople, setCoveredPeople] = useState<PersonRecord[]>([])
  const [documents, setDocuments] = useState<DocumentRecord[]>([])
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    void (async () => {
      const record = await get<PolicyRecord>(id)
      if (record?.kind !== 'policy' || record.deleted) {
        throw new Error('This policy could not be found in the encrypted vault.')
      }
      const [policyHolder, covered, linkedDocuments] = await Promise.all([
        get<PersonRecord>(record.holderId),
        Promise.all(record.coveredIds.map((personId) => get<PersonRecord>(personId))),
        Promise.all(record.documentIds.map((documentId) => get<DocumentRecord>(documentId))),
      ])
      if (active) {
        setPolicy(record)
        if (policyHolder?.kind === 'person' && !policyHolder.deleted) setHolder(policyHolder)
        setCoveredPeople(covered.filter((person): person is PersonRecord =>
          person?.kind === 'person' && !person.deleted,
        ))
        setDocuments(linkedDocuments.filter((document): document is DocumentRecord =>
          document?.kind === 'document' && !document.deleted,
        ))
      }
    })().catch((error: unknown) => {
      if (active) setMessage(error instanceof Error ? error.message : 'Could not load policy details.')
    })
    return () => { active = false }
  }, [id])

  if (message) {
    return <section className="space-y-3"><p role="alert">{message}</p><Link className="underline" to="/insurance">Back to Insurance</Link></section>
  }
  if (!policy) return <p role="status">Loading policy...</p>

  const helpline = policy.helpline?.replace(/[^\d+*#,;]/g, '')

  return (
    <section className="space-y-4">
      <Link className="underline" to="/insurance">Back to Insurance</Link>
      <h1 className="text-2xl font-semibold">{policy.insurer} — {policy.planName}</h1>
      <dl className="grid gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2">
        <div><dt className="font-medium">Policy number</dt><dd>{policy.policyNumber}</dd></div>
        <div><dt className="font-medium">Policy type</dt><dd>{policy.policyType.replaceAll('_', ' ')}</dd></div>
        <div><dt className="font-medium">Policy holder</dt><dd>{holder?.fullName ?? 'Profile unavailable'}</dd></div>
        <div><dt className="font-medium">Sum insured</dt><dd>{policy.sumInsured.toLocaleString()}</dd></div>
        <div><dt className="font-medium">Policy period</dt><dd>{policy.startDate} to {policy.endDate}</dd></div>
        {policy.premium !== undefined && <div><dt className="font-medium">Premium</dt><dd>{policy.premium.toLocaleString()}</dd></div>}
        {policy.premiumDueDate && <div><dt className="font-medium">Premium due date</dt><dd>{policy.premiumDueDate}</dd></div>}
        {policy.tpa && <div><dt className="font-medium">TPA</dt><dd>{policy.tpa}</dd></div>}
        {policy.nominee && <div><dt className="font-medium">Nominee</dt><dd>{policy.nominee}</dd></div>}
        {policy.roomRentLimit && <div><dt className="font-medium">Room rent limit</dt><dd>{policy.roomRentLimit}</dd></div>}
        {policy.coPayPercent !== undefined && <div><dt className="font-medium">Co-pay</dt><dd>{policy.coPayPercent}%</dd></div>}
      </dl>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Covered family members</h2>
        <ul className="list-disc pl-5">{coveredPeople.map((person) => <li key={person.id}>{person.fullName}</li>)}</ul>
        {policy.policyType === 'floater' && <p className="text-sm text-muted">The sum insured is shared across covered family members.</p>}
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Waiting periods</h2>
        {policy.waitingPeriods.length
          ? <ul className="list-disc pl-5">{policy.waitingPeriods.map((period) => <li key={`${period.what}-${period.until}`}>{period.what} — until {period.until}</li>)}</ul>
          : <p className="text-muted">No waiting periods recorded.</p>}
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Policy documents</h2>
        {documents.length
          ? <ul className="list-disc pl-5">{documents.map((document) => <li key={document.id}>{document.file.name}</li>)}</ul>
          : <p className="text-muted">No policy documents attached.</p>}
      </section>
      {helpline && <a className="inline-flex min-h-touch items-center underline" href={`tel:${helpline}`}>Call {policy.helpline}</a>}
    </section>
  )
}
