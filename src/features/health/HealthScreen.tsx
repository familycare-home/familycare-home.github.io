import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { DocumentRecord, MedicationRecord, PersonRecord, VaultRecord } from '../../core/types'
import { get, put } from '../../store/repo'
import { listBlobPaths } from '../../store/db'
import { Button } from '../../ui/Button'
import { confirmedLabRows, groupLabSeries } from './labs'
import { getSecrets } from '../../store/session'

export function HealthScreen() {
  const [people, setPeople] = useState<PersonRecord[]>([])
  const [personId, setPersonId] = useState('')
  const [documents, setDocuments] = useState<DocumentRecord[]>([])
  const [medications, setMedications] = useState<MedicationRecord[]>([])
  const [name, setName] = useState('')
  const [dose, setDose] = useState('')
  const [frequency, setFrequency] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [prescribedBy, setPrescribedBy] = useState('')
  const [documentId, setDocumentId] = useState('')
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
      const availablePeople = records.filter((record): record is PersonRecord => record.kind === 'person')
      setPeople(availablePeople)
      setPersonId((current) => current || availablePeople[0]?.id || '')
      setDocuments(records.filter((record): record is DocumentRecord => record.kind === 'document'))
      setMedications(records.filter((record): record is MedicationRecord => record.kind === 'medication'))
    })().catch((error: unknown) => {
      if (active) setMessage(error instanceof Error ? error.message : 'Could not load health records.')
    })
    return () => { active = false }
  }, [])

  const person = people.find((item) => item.id === personId)
  const labs = useMemo(() => confirmedLabRows(documents, personId), [documents, personId])
  const series = useMemo(() => groupLabSeries(labs), [labs])
  const personMedications = medications.filter((medication) => medication.personId === personId)

  async function addMedication(event: FormEvent) {
    event.preventDefault()
    if (!person || !name.trim() || !dose.trim() || !frequency.trim() || (start && end && end < start)) {
      setMessage('Choose a person and enter a medication, dose, frequency, and valid dates.')
      return
    }
    const medication: MedicationRecord = {
      id: crypto.randomUUID(),
      kind: 'medication',
      updatedAt: new Date().toISOString(),
      updatedBy: 'device',
      personId,
      name: name.trim(),
      dose: dose.trim(),
      frequency: frequency.trim(),
      start: start || undefined,
      end: end || undefined,
      prescribedBy: prescribedBy.trim() || undefined,
      documentId: documentId || undefined,
    }
    try {
      await put(medication)
      setMedications((current) => [...current, medication])
      setName('')
      setDose('')
      setFrequency('')
      setStart('')
      setEnd('')
      setPrescribedBy('')
      setDocumentId('')
      setMessage('Medication saved encrypted.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save this medication.')
    }
  }

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-semibold">Health</h1>
      {message && <p role="status">{message}</p>}
      <label className="block max-w-xl space-y-1">
        <span>Family member</span>
        <select aria-label="Health person" value={personId} onChange={(event) => setPersonId(event.target.value)} className="min-h-touch w-full rounded-lg border px-3">
          <option value="">Choose a person</option>
          {people.map((member) => <option key={member.id} value={member.id}>{member.fullName}</option>)}
        </select>
      </label>
      {person && (
        <>
          <section className="rounded-xl border border-border bg-surface p-4">
            <h2 className="text-xl font-semibold">{person.fullName}: allergies and conditions</h2>
            <p>Allergies: {person.allergies.length ? person.allergies.join(', ') : 'None recorded'}</p>
            <p>Conditions: {person.conditions.filter((condition) => condition.active).map((condition) => condition.name).join(', ') || 'None recorded'}</p>
          </section>
          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Confirmed lab trends</h2>
            {!series.length && <p className="text-muted">No confirmed lab values for this person yet. Review and file a lab report first.</p>}
            {series.map((group) => {
              const chartRows = group.rows.flatMap((row) => {
                const numericValue = Number(row.value)
                return row.date && Number.isFinite(numericValue) ? [{ date: row.date, value: numericValue }] : []
              })
              return (
                <section key={group.key} className="space-y-3 rounded-xl border border-border bg-surface p-4">
                  <h3 className="font-semibold">{group.test}{group.unit ? ` (${group.unit})` : ''}</h3>
                  {chartRows.length > 0 && (
                    <div className="h-56" aria-label={`${group.test} ${group.unit} trend chart`}>
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartRows}>
                          <XAxis dataKey="date" /><YAxis /><Tooltip />
                          <Line type="monotone" dataKey="value" stroke="#174c4c" />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                  {!chartRows.length && <p className="text-sm text-muted">Values are shown exactly as printed; numeric dated values are needed for a chart.</p>}
                  <table className="w-full border-collapse text-left text-sm">
                    <caption className="sr-only">{group.test} values</caption>
                    <thead><tr><th className="border-b p-2">Date</th><th className="border-b p-2">Value</th><th className="border-b p-2">Reference range</th></tr></thead>
                    <tbody>{group.rows.map((row) => <tr key={`${row.documentId}-${row.test}-${row.value}`}><td className="border-b p-2">{row.date || 'Not recorded'}</td><td className="border-b p-2">{row.value} {row.unit}</td><td className="border-b p-2">{row.range}</td></tr>)}</tbody>
                  </table>
                </section>
              )
            })}
          </section>
          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Medications</h2>
            {personMedications.length
              ? <ul className="space-y-2">{personMedications.map((medication) => <li key={medication.id} className="rounded-xl border border-border bg-surface p-3"><strong>{medication.name}</strong> — {medication.dose}, {medication.frequency}<p>{medication.start ?? 'Start not recorded'} to {medication.end ?? 'Ongoing'}</p>{medication.prescribedBy && <p>Prescribed by: {medication.prescribedBy}</p>}</li>)}</ul>
              : <p className="text-muted">No medications recorded.</p>}
            {getSecrets()?.role === 'editor' && <form onSubmit={(event) => void addMedication(event)} className="space-y-3 rounded-xl border border-border bg-surface p-4">
              <h3 className="font-semibold">Add medication</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1"><span>Name</span><input aria-label="Medication name" value={name} onChange={(event) => setName(event.target.value)} required className="min-h-touch w-full rounded-lg border px-3" /></label>
                <label className="space-y-1"><span>Dose</span><input aria-label="Medication dose" value={dose} onChange={(event) => setDose(event.target.value)} required className="min-h-touch w-full rounded-lg border px-3" /></label>
                <label className="space-y-1"><span>Frequency</span><input aria-label="Medication frequency" value={frequency} onChange={(event) => setFrequency(event.target.value)} required className="min-h-touch w-full rounded-lg border px-3" /></label>
                <label className="space-y-1"><span>Start date</span><input aria-label="Medication start" type="date" value={start} onChange={(event) => setStart(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
                <label className="space-y-1"><span>End date</span><input aria-label="Medication end" type="date" value={end} onChange={(event) => setEnd(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
                <label className="space-y-1"><span>Prescribed by</span><input aria-label="Prescribed by" value={prescribedBy} onChange={(event) => setPrescribedBy(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
                <label className="space-y-1 sm:col-span-2"><span>Prescription document</span><select aria-label="Medication document" value={documentId} onChange={(event) => setDocumentId(event.target.value)} className="min-h-touch w-full rounded-lg border px-3"><option value="">No document linked</option>{documents.filter((document) => document.personId === personId && document.status === 'filed').map((document) => <option key={document.id} value={document.id}>{document.title}</option>)}</select></label>
              </div>
              <Button type="submit">Save medication</Button>
            </form>}
          </section>
        </>
      )}
      {!people.length && <p className="text-muted">Create a family profile to add health records.</p>}
    </section>
  )
}
