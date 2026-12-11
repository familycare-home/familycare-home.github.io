import { useEffect, useState } from 'react'
import type { ClaimRecord, DocumentRecord, PersonRecord, PolicyRecord, VaultRecord } from '../../core/types'
import { renewalStatus } from '../../core/types'
import { get, put } from '../../store/repo'
import { listBlobPaths } from '../../store/db'
import { PolicyForm } from './PolicyForm'
import { buildCoverageRows } from './coverage'
import { Link } from 'react-router-dom'
import { ClaimForm } from './ClaimForm'
import { getSecrets } from '../../store/session'

export function InsuranceScreen() {
  const [policies, setPolicies] = useState<PolicyRecord[]>([])
  const [people, setPeople] = useState<PersonRecord[]>([])
  const [documents, setDocuments] = useState<DocumentRecord[]>([])
  const [claims, setClaims] = useState<ClaimRecord[]>([])
  const [message, setMessage] = useState('')
  const canEdit = getSecrets()?.role === 'editor'

  useEffect(() => {
    let active = true
    void (async () => {
      const paths = await listBlobPaths()
      const ids = paths
        .filter((path) => path.startsWith('data/r/') && path.endsWith('.enc'))
        .map((path) => path.slice('data/r/'.length, -'.enc'.length))
      const records = (await Promise.all(ids.map((id) => get<VaultRecord>(id))))
        .filter((record): record is VaultRecord => !!record && !record.deleted)
      if (!active) return
      setPolicies(records.filter((record): record is PolicyRecord => record.kind === 'policy'))
      setPeople(records.filter((record): record is PersonRecord => record.kind === 'person'))
      setDocuments(records.filter((record): record is DocumentRecord => record.kind === 'document'))
      setClaims(records.filter((record): record is ClaimRecord => record.kind === 'claim'))
    })().catch((error: unknown) => {
      if (active) setMessage(error instanceof Error ? error.message : 'Could not load insurance records.')
    })
    return () => { active = false }
  }, [])

  async function savePolicy(policy: PolicyRecord) {
    await put(policy)
    setPolicies((current) => [...current, policy])
  }

  async function saveClaim(claim: ClaimRecord) {
    await put(claim)
    setClaims((current) => current.some((item) => item.id === claim.id)
      ? current.map((item) => item.id === claim.id ? claim : item)
      : [...current, claim])
  }

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-semibold">Insurance</h1>
      {canEdit && <PolicyForm people={people} documents={documents} onSave={savePolicy} />}
      {!canEdit && <p className="text-muted">Viewer access is read-only.</p>}
      {message && <p role="alert">{message}</p>}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Claims</h2>
        {canEdit && policies.length > 0 && <ClaimForm policies={policies} people={people} documents={documents} onSave={saveClaim} />}
        {policies.length === 0 && <p className="text-muted">Add a policy before recording a claim.</p>}
        {claims.map((claim) => (
          <article key={claim.id} className="space-y-2 rounded-xl border border-border bg-surface p-4">
            <h3 className="font-semibold">{people.find((person) => person.id === claim.personId)?.fullName ?? 'Person unavailable'} — {claim.hospital}</h3>
            <p>{policies.find((policy) => policy.id === claim.policyId)?.planName ?? 'Policy unavailable'}</p>
            {canEdit && <ClaimForm claim={claim} policies={policies} people={people} documents={documents} onSave={saveClaim} />}
          </article>
        ))}
      </section>
      <section aria-label="Coverage matrix" className="space-y-3">
        <h2 className="text-xl font-semibold">Coverage matrix</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {buildCoverageRows(people, policies).map((row) => (
            <article key={row.personId} className="space-y-2 rounded-xl border border-border bg-surface p-4">
              <h3 className="font-semibold">{row.personName}</h3>
              {row.policies.length === 0 && <p className="text-sm text-muted">No policies cover this person.</p>}
              {row.policies.map((policy) => (
                <div key={policy.id} className="border-t border-border pt-2">
                  <p>{policy.insurer} — {policy.planName}</p>
                  <p>Policy sum insured: {policy.sumInsured.toLocaleString()}</p>
                  {policy.policyType === 'floater' && (
                    <p className="text-sm text-muted">Shared family floater amount; not an individual allocation.</p>
                  )}
                </div>
              ))}
            </article>
          ))}
        </div>
      </section>
      <div className="grid gap-3 sm:grid-cols-2">
        {policies.map((policy) => {
          const status = renewalStatus(policy, new Date().toISOString().slice(0, 10))
          const coveredNames = policy.coveredIds
            .map((id) => people.find((person) => person.id === id)?.fullName)
            .filter((name): name is string => !!name)
          return (
            <article key={policy.id} className="space-y-2 rounded-xl border border-border bg-surface p-4">
              <h2 className="font-semibold">{policy.insurer} — {policy.planName}</h2>
              <p>{policy.policyType.replaceAll('_', ' ')}</p>
              <p>Policy number: {policy.policyNumber}</p>
              <p>Sum insured: {policy.sumInsured.toLocaleString()}</p>
              <p>Covered: {coveredNames.join(', ')}</p>
              <p>{policy.startDate} to {policy.endDate}</p>
              <p className={status === 'expired' ? 'text-red-700' : status === 'due_soon' ? 'text-amber-700' : 'text-primary'}>{status}</p>
              {policy.helpline && <a className="underline" href={`tel:${policy.helpline}`}>Call {policy.helpline}</a>}
              {policy.waitingPeriods.map((period) => (
                <p key={`${period.what}-${period.until}`}>{period.what}: until {period.until}</p>
              ))}
              {policy.documentIds.map((id) => {
                const document = documents.find((item) => item.id === id)
                return document ? <p key={id}>{document.file.name}</p> : null
              })}
              <Link className="inline-flex min-h-touch items-center underline" to={`/insurance/${policy.id}`}>Policy details for {policy.planName}</Link>
            </article>
          )
        })}
      </div>
    </section>
  )
}
