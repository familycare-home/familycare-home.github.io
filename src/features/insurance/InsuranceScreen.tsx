import { useEffect, useState } from 'react'
import type { PersonRecord, PolicyRecord, VaultRecord } from '../../core/types'
import { renewalStatus } from '../../core/types'
import { get, put } from '../../store/repo'
import { listBlobPaths } from '../../store/db'
import { Button } from '../../ui/Button'

export function InsuranceScreen() {
  const [policies, setPolicies] = useState<PolicyRecord[]>([])
  const [people, setPeople] = useState<PersonRecord[]>([])
  const [insurer, setInsurer] = useState('')
  const [planName, setPlanName] = useState('')
  const [policyNumber, setPolicyNumber] = useState('')
  const [sumInsured, setSumInsured] = useState('')
  const [endDate, setEndDate] = useState('')
  const [holderId, setHolderId] = useState('')
  const [coveredIds, setCoveredIds] = useState<string[]>([])
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    void (async () => {
      const paths = await listBlobPaths()
      const ids = paths
        .filter((path) => path.startsWith('data/r/') && path.endsWith('.enc'))
        .map((path) => path.slice('data/r/'.length, -'.enc'.length))
      const records = await Promise.all(ids.map((id) => get<VaultRecord>(id)))
      if (active) {
        setPolicies(records.filter((record): record is PolicyRecord =>
          record?.kind === 'policy' && !record.deleted,
        ))
        setPeople(records.filter((record): record is PersonRecord =>
          record?.kind === 'person' && !record.deleted,
        ))
      }
    })().catch((error: unknown) => {
      if (active) setMessage(error instanceof Error ? error.message : 'Could not load policies.')
    })
    return () => { active = false }
  }, [])

  async function addPolicy() {
    const amount = Number(sumInsured)
    if (!insurer.trim() || !planName.trim() || !policyNumber.trim() ||
      !Number.isFinite(amount) || amount <= 0 || !people.some((person) => person.id === holderId)) {
      setMessage('Enter the insurer, plan, policy number, a positive sum insured, and a policy holder.')
      return
    }
    const policy: PolicyRecord = {
      id: crypto.randomUUID(),
      kind: 'policy',
      updatedAt: new Date().toISOString(),
      updatedBy: 'device',
      insurer: insurer.trim(),
      planName: planName.trim(),
      policyNumber: policyNumber.trim(),
      policyType: 'individual',
      holderId,
      coveredIds: [...new Set([holderId, ...coveredIds])],
      sumInsured: amount,
      startDate: new Date().toISOString().slice(0, 10),
      endDate: endDate || '2099-12-31',
      waitingPeriods: [],
      documentIds: [],
    }
    try {
      await put(policy)
      setPolicies((current) => [...current, policy])
      setMessage('Policy saved encrypted.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save this policy.')
    }
  }

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-semibold">Insurance</h1>
      <div className="grid gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2">
        <input aria-label="Insurer" value={insurer} onChange={(event) => setInsurer(event.target.value)} placeholder="Insurer" className="min-h-touch rounded-lg border px-3" />
        <input aria-label="Plan name" value={planName} onChange={(event) => setPlanName(event.target.value)} placeholder="Plan name" className="min-h-touch rounded-lg border px-3" />
        <input aria-label="Policy number" value={policyNumber} onChange={(event) => setPolicyNumber(event.target.value)} placeholder="Policy number" className="min-h-touch rounded-lg border px-3" />
        <input aria-label="Sum insured" type="number" value={sumInsured} onChange={(event) => setSumInsured(event.target.value)} placeholder="Sum insured" className="min-h-touch rounded-lg border px-3" />
        <input aria-label="End date" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className="min-h-touch rounded-lg border px-3" />
        <label className="space-y-1">
          <span>Policy holder</span>
          <select aria-label="Policy holder" value={holderId} onChange={(event) => setHolderId(event.target.value)} className="min-h-touch w-full rounded-lg border px-3">
            <option value="">Choose a person</option>
            {people.map((person) => <option key={person.id} value={person.id}>{person.fullName}</option>)}
          </select>
        </label>
        <fieldset className="space-y-1">
          <legend>Covered family members</legend>
          {people.map((person) => (
            <label key={person.id} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={coveredIds.includes(person.id) || person.id === holderId}
                onChange={(event) => setCoveredIds((current) => event.target.checked
                  ? [...new Set([...current, person.id])]
                  : current.filter((id) => id !== person.id))}
              />
              {person.fullName}
            </label>
          ))}
          {people.length === 0 && <p className="text-sm text-muted">Create a family profile before adding a policy.</p>}
        </fieldset>
        <Button type="button" onClick={addPolicy}>Add policy</Button>
      </div>
      {message && <p role="status">{message}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {policies.map((policy) => {
          const status = renewalStatus(policy, new Date().toISOString().slice(0, 10))
          return (
            <article key={policy.id} className="rounded-xl border border-border bg-surface p-4">
              <h2 className="font-semibold">{policy.insurer} — {policy.planName}</h2>
              <p>Sum insured: {policy.sumInsured.toLocaleString()}</p>
              <p className={status === 'expired' ? 'text-red-700' : status === 'due_soon' ? 'text-amber-700' : 'text-primary'}>{status}</p>
            </article>
          )
        })}
      </div>
    </section>
  )
}
