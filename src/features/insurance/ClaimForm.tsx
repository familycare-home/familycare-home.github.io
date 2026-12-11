import { useState, type FormEvent } from 'react'
import type { ClaimRecord, DocumentRecord, PersonRecord, PolicyRecord } from '../../core/types'
import { Button } from '../../ui/Button'

interface ClaimFormProps {
  policies: PolicyRecord[]
  people: PersonRecord[]
  documents: DocumentRecord[]
  claim?: ClaimRecord
  onSave: (claim: ClaimRecord) => Promise<void>
}

const statuses: ClaimRecord['status'][] = ['planned', 'submitted', 'query', 'approved', 'rejected', 'paid']

export function ClaimForm({ policies, people, documents, claim, onSave }: ClaimFormProps) {
  const [policyId, setPolicyId] = useState(claim?.policyId ?? '')
  const [personId, setPersonId] = useState(claim?.personId ?? '')
  const [hospital, setHospital] = useState(claim?.hospital ?? '')
  const [admitted, setAdmitted] = useState(claim?.admitted ?? '')
  const [claimed, setClaimed] = useState(claim ? String(claim.claimed) : '')
  const [approved, setApproved] = useState(claim?.approved === undefined ? '' : String(claim.approved))
  const [status, setStatus] = useState<ClaimRecord['status']>(claim?.status ?? 'planned')
  const [documentIds, setDocumentIds] = useState<string[]>(claim?.documentIds ?? [])
  const [notes, setNotes] = useState(claim?.notes ?? '')
  const [message, setMessage] = useState('')

  const coveredPeople = people.filter((person) =>
    policies.find((policy) => policy.id === policyId)?.coveredIds.includes(person.id),
  )

  async function submit(event: FormEvent) {
    event.preventDefault()
    const claimedAmount = Number(claimed)
    const approvedAmount = approved ? Number(approved) : undefined
    const policy = policies.find((item) => item.id === policyId)
    if (!policy || !policy.coveredIds.includes(personId) ||
      !people.some((person) => person.id === personId) ||
      !hospital.trim() || !Number.isFinite(claimedAmount) || claimedAmount <= 0 ||
      (approvedAmount !== undefined &&
        (!Number.isFinite(approvedAmount) || approvedAmount < 0 || approvedAmount > claimedAmount)) ||
      documentIds.some((id) => !documents.some((document) => document.id === id))) {
      setMessage('Choose a covered person and policy, and enter valid claim amounts and documents.')
      return
    }

    const nextClaim: ClaimRecord = {
      id: claim?.id ?? crypto.randomUUID(),
      kind: 'claim',
      updatedAt: new Date().toISOString(),
      updatedBy: claim?.updatedBy ?? 'device',
      policyId,
      personId,
      hospital: hospital.trim(),
      admitted: admitted || undefined,
      claimed: claimedAmount,
      approved: approvedAmount,
      status,
      documentIds,
      notes: notes.trim() || undefined,
    }
    try {
      await onSave(nextClaim)
      setMessage(claim ? 'Claim updated encrypted.' : 'Claim saved encrypted.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save this claim.')
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-3 rounded-xl border border-border bg-surface p-4">
      <h3 className="font-semibold">{claim ? 'Update claim' : 'Add claim'}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1"><span>Policy</span><select aria-label="Claim policy" value={policyId} onChange={(event) => { setPolicyId(event.target.value); setPersonId('') }} required className="min-h-touch w-full rounded-lg border px-3"><option value="">Choose a policy</option>{policies.map((policy) => <option key={policy.id} value={policy.id}>{policy.insurer} — {policy.planName}</option>)}</select></label>
        <label className="space-y-1"><span>Person</span><select aria-label="Claim person" value={personId} onChange={(event) => setPersonId(event.target.value)} required className="min-h-touch w-full rounded-lg border px-3"><option value="">Choose a covered person</option>{coveredPeople.map((person) => <option key={person.id} value={person.id}>{person.fullName}</option>)}</select></label>
        <label className="space-y-1"><span>Hospital</span><input aria-label="Claim hospital" value={hospital} onChange={(event) => setHospital(event.target.value)} required className="min-h-touch w-full rounded-lg border px-3" /></label>
        <label className="space-y-1"><span>Admission date</span><input aria-label="Admission date" type="date" value={admitted} onChange={(event) => setAdmitted(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
        <label className="space-y-1"><span>Claimed amount</span><input aria-label="Claimed amount" type="number" min="0.01" step="any" value={claimed} onChange={(event) => setClaimed(event.target.value)} required className="min-h-touch w-full rounded-lg border px-3" /></label>
        <label className="space-y-1"><span>Approved amount</span><input aria-label="Approved amount" type="number" min="0" step="any" max={claimed || undefined} value={approved} onChange={(event) => setApproved(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
        <label className="space-y-1"><span>Status</span><select aria-label="Claim status" value={status} onChange={(event) => setStatus(event.target.value as ClaimRecord['status'])} className="min-h-touch w-full rounded-lg border px-3">{statuses.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
      </div>
      <label className="block space-y-1"><span>Notes</span><textarea aria-label="Claim notes" value={notes} onChange={(event) => setNotes(event.target.value)} className="min-h-20 w-full rounded-lg border px-3 py-2" /></label>
      <fieldset className="space-y-2">
        <legend className="font-medium">Claim documents</legend>
        {documents.map((document) => <label key={document.id} className="flex items-center gap-2"><input aria-label={`Claim document: ${document.file.name}`} type="checkbox" checked={documentIds.includes(document.id)} onChange={(event) => setDocumentIds((current) => event.target.checked ? [...new Set([...current, document.id])] : current.filter((id) => id !== document.id))} />{document.file.name}</label>)}
        {documents.length === 0 && <p className="text-sm text-muted">No uploaded documents are available.</p>}
      </fieldset>
      <Button type="submit">{claim ? 'Save claim changes' : 'Save claim'}</Button>
      {message && <p role="status">{message}</p>}
    </form>
  )
}
