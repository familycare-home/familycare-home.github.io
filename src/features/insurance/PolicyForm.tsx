import { useState, type FormEvent } from 'react'
import type { DocumentRecord, PersonRecord, PolicyRecord } from '../../core/types'
import { Button } from '../../ui/Button'

interface PolicyFormProps {
  people: PersonRecord[]
  documents: DocumentRecord[]
  onSave: (policy: PolicyRecord) => Promise<void>
}

export function PolicyForm({ people, documents, onSave }: PolicyFormProps) {
  const [insurer, setInsurer] = useState('')
  const [planName, setPlanName] = useState('')
  const [policyNumber, setPolicyNumber] = useState('')
  const [policyType, setPolicyType] = useState<PolicyRecord['policyType']>('individual')
  const [holderId, setHolderId] = useState('')
  const [coveredIds, setCoveredIds] = useState<string[]>([])
  const [sumInsured, setSumInsured] = useState('')
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10))
  const [endDate, setEndDate] = useState('')
  const [premium, setPremium] = useState('')
  const [premiumDueDate, setPremiumDueDate] = useState('')
  const [tpa, setTpa] = useState('')
  const [helpline, setHelpline] = useState('')
  const [nominee, setNominee] = useState('')
  const [roomRentLimit, setRoomRentLimit] = useState('')
  const [coPayPercent, setCoPayPercent] = useState('')
  const [waitingPeriods, setWaitingPeriods] = useState<PolicyRecord['waitingPeriods']>([])
  const [documentIds, setDocumentIds] = useState<string[]>([])
  const [message, setMessage] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    const sum = Number(sumInsured)
    const premiumAmount = premium ? Number(premium) : undefined
    const coPay = coPayPercent ? Number(coPayPercent) : undefined
    if (!insurer.trim() || !planName.trim() || !policyNumber.trim() ||
      !people.some((person) => person.id === holderId) ||
      !Number.isFinite(sum) || sum <= 0 ||
      (premiumAmount !== undefined && (!Number.isFinite(premiumAmount) || premiumAmount <= 0)) ||
      (coPay !== undefined && (!Number.isFinite(coPay) || coPay < 0 || coPay > 100)) ||
      !startDate || !endDate || endDate < startDate ||
      waitingPeriods.some((period) => !period.what.trim() || !period.until)) {
      setMessage('Complete the required fields with valid dates and amounts.')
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
      policyType,
      holderId,
      coveredIds: [...new Set([holderId, ...coveredIds])],
      sumInsured: sum,
      startDate,
      endDate,
      premium: premiumAmount,
      premiumDueDate: premiumDueDate || undefined,
      tpa: tpa.trim() || undefined,
      helpline: helpline.trim() || undefined,
      nominee: nominee.trim() || undefined,
      roomRentLimit: roomRentLimit.trim() || undefined,
      coPayPercent: coPay,
      waitingPeriods: waitingPeriods.map((period) => ({
        what: period.what.trim(),
        until: period.until,
      })),
      documentIds,
    }
    try {
      await onSave(policy)
      setMessage('Policy saved encrypted.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save this policy.')
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4 rounded-xl border border-border bg-surface p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1"><span>Insurer</span><input aria-label="Insurer" value={insurer} onChange={(event) => setInsurer(event.target.value)} required className="min-h-touch w-full rounded-lg border px-3" /></label>
        <label className="space-y-1"><span>Plan name</span><input aria-label="Plan name" value={planName} onChange={(event) => setPlanName(event.target.value)} required className="min-h-touch w-full rounded-lg border px-3" /></label>
        <label className="space-y-1"><span>Policy number</span><input aria-label="Policy number" value={policyNumber} onChange={(event) => setPolicyNumber(event.target.value)} required className="min-h-touch w-full rounded-lg border px-3" /></label>
        <label className="space-y-1">
          <span>Policy type</span>
          <select aria-label="Policy type" value={policyType} onChange={(event) => setPolicyType(event.target.value as PolicyRecord['policyType'])} className="min-h-touch w-full rounded-lg border px-3">
            <option value="individual">Individual</option><option value="floater">Family floater</option>
            <option value="group_employer">Employer group</option><option value="government">Government</option>
            <option value="top_up">Top-up</option><option value="critical_illness">Critical illness</option><option value="other">Other</option>
          </select>
        </label>
        <label className="space-y-1">
          <span>Policy holder</span>
          <select aria-label="Policy holder" value={holderId} onChange={(event) => setHolderId(event.target.value)} required className="min-h-touch w-full rounded-lg border px-3">
            <option value="">Choose a person</option>
            {people.map((person) => <option key={person.id} value={person.id}>{person.fullName}</option>)}
          </select>
        </label>
        <label className="space-y-1"><span>Sum insured</span><input aria-label="Sum insured" type="number" min="0.01" step="any" value={sumInsured} onChange={(event) => setSumInsured(event.target.value)} required className="min-h-touch w-full rounded-lg border px-3" /></label>
        <label className="space-y-1"><span>Start date</span><input aria-label="Start date" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required className="min-h-touch w-full rounded-lg border px-3" /></label>
        <label className="space-y-1"><span>End date</span><input aria-label="End date" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} required className="min-h-touch w-full rounded-lg border px-3" /></label>
        <label className="space-y-1"><span>Premium</span><input aria-label="Premium" type="number" min="0.01" step="any" value={premium} onChange={(event) => setPremium(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
        <label className="space-y-1"><span>Premium due date</span><input aria-label="Premium due date" type="date" value={premiumDueDate} onChange={(event) => setPremiumDueDate(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
        <label className="space-y-1"><span>TPA</span><input aria-label="TPA" value={tpa} onChange={(event) => setTpa(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
        <label className="space-y-1"><span>Helpline</span><input aria-label="Helpline" value={helpline} onChange={(event) => setHelpline(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
        <label className="space-y-1"><span>Nominee</span><input aria-label="Nominee" value={nominee} onChange={(event) => setNominee(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
        <label className="space-y-1"><span>Room rent limit</span><input aria-label="Room rent limit" value={roomRentLimit} onChange={(event) => setRoomRentLimit(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
        <label className="space-y-1"><span>Co-pay percentage</span><input aria-label="Co-pay percentage" type="number" min="0" max="100" value={coPayPercent} onChange={(event) => setCoPayPercent(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
      </div>
      <fieldset className="space-y-2">
        <legend className="font-medium">Covered family members</legend>
        {people.map((person) => (
          <label key={person.id} className="flex items-center gap-2">
            <input
              aria-label={`Covered: ${person.fullName}`}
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
      <fieldset className="space-y-2">
        <legend className="font-medium">Waiting periods</legend>
        {waitingPeriods.map((period, index) => (
          <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input aria-label={`Waiting period ${index + 1}`} value={period.what} onChange={(event) => setWaitingPeriods((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, what: event.target.value } : item))} placeholder="What is waiting?" className="min-h-touch rounded-lg border px-3" />
            <input aria-label={`Waiting period end ${index + 1}`} type="date" value={period.until} onChange={(event) => setWaitingPeriods((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, until: event.target.value } : item))} className="min-h-touch rounded-lg border px-3" />
            <Button type="button" variant="secondary" aria-label={`Remove waiting period ${index + 1}`} onClick={() => setWaitingPeriods((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Remove</Button>
          </div>
        ))}
        <Button type="button" variant="secondary" onClick={() => setWaitingPeriods((current) => [...current, { what: '', until: '' }])}>Add waiting period</Button>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="font-medium">Policy documents</legend>
        {documents.map((document) => (
          <label key={document.id} className="flex items-center gap-2">
            <input type="checkbox" checked={documentIds.includes(document.id)} onChange={(event) => setDocumentIds((current) => event.target.checked ? [...new Set([...current, document.id])] : current.filter((id) => id !== document.id))} />
            {document.file.name}
          </label>
        ))}
        {documents.length === 0 && <p className="text-sm text-muted">No uploaded documents are available.</p>}
      </fieldset>
      <Button type="submit">Add policy</Button>
      {message && <p role="status">{message}</p>}
    </form>
  )
}
