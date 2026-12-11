import { useState } from 'react'
import type { PolicyRecord } from '../../core/types'
import { renewalStatus } from '../../core/types'
import { put } from '../../store/repo'
import { Button } from '../../ui/Button'

export function InsuranceScreen() {
  const [policies, setPolicies] = useState<PolicyRecord[]>([])
  const [insurer, setInsurer] = useState('')
  const [planName, setPlanName] = useState('')
  const [policyNumber, setPolicyNumber] = useState('')
  const [sumInsured, setSumInsured] = useState('')
  const [endDate, setEndDate] = useState('')

  async function addPolicy() {
    if (!insurer || !planName || !policyNumber) return
    const policy: PolicyRecord = {
      id: crypto.randomUUID(), kind: 'policy', updatedAt: new Date().toISOString(), updatedBy: 'device',
      insurer, planName, policyNumber, policyType: 'individual', holderId: '', coveredIds: [],
      sumInsured: Number(sumInsured), startDate: new Date().toISOString().slice(0, 10),
      endDate: endDate || '2099-12-31', waitingPeriods: [], documentIds: [],
    }
    await put(policy)
    setPolicies((current) => [...current, policy])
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
        <Button type="button" onClick={addPolicy}>Add policy</Button>
      </div>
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
