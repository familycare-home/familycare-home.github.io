import { useEffect, useState } from 'react'
import type { DocumentRecord, PersonRecord, PolicyRecord, VaultRecord } from '../../core/types'
import { renewalStatus } from '../../core/types'
import { get, put } from '../../store/repo'
import { listBlobPaths } from '../../store/db'
import { PolicyForm } from './PolicyForm'

export function InsuranceScreen() {
  const [policies, setPolicies] = useState<PolicyRecord[]>([])
  const [people, setPeople] = useState<PersonRecord[]>([])
  const [documents, setDocuments] = useState<DocumentRecord[]>([])
  const [message, setMessage] = useState('')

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
    })().catch((error: unknown) => {
      if (active) setMessage(error instanceof Error ? error.message : 'Could not load insurance records.')
    })
    return () => { active = false }
  }, [])

  async function savePolicy(policy: PolicyRecord) {
    await put(policy)
    setPolicies((current) => [...current, policy])
  }

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-semibold">Insurance</h1>
      <PolicyForm people={people} documents={documents} onSave={savePolicy} />
      {message && <p role="alert">{message}</p>}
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
            </article>
          )
        })}
      </div>
    </section>
  )
}
