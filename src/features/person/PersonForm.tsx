import { useState, type FormEvent } from 'react'
import type { PersonRecord } from '../../core/types'
import { put, remove } from '../../store/repo'
import { Button } from '../../ui/Button'

interface PersonFormProps {
  person?: PersonRecord
  onSaved: () => void
  onCancelled: () => void
}

export function PersonForm({ person, onSaved, onCancelled }: PersonFormProps) {
  const [fullName, setFullName] = useState(person?.fullName ?? '')
  const [relation, setRelation] = useState(person?.relation ?? '')
  const [dob, setDob] = useState(person?.dob ?? '')
  const [bloodGroup, setBloodGroup] = useState(person?.bloodGroup ?? '')
  const [allergies, setAllergies] = useState(person?.allergies.join(', ') ?? '')
  const [conditions, setConditions] = useState(person?.conditions.filter((condition) => condition.active).map((condition) => condition.name).join('\n') ?? '')
  const [emergencyContacts, setEmergencyContacts] = useState(person?.emergencyContacts.map((contact) => `${contact.name} | ${contact.phone}`).join('\n') ?? '')
  const [deleteName, setDeleteName] = useState('')
  const [error, setError] = useState('')

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!fullName.trim() || !relation.trim()) {
      setError('Name and relation are required.')
      return
    }
    const parsedContacts = emergencyContacts.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
      const [name = '', phone = ''] = line.split('|').map((part) => part.trim())
      return { name, phone }
    })
    if (parsedContacts.some((contact) => !contact.name || !contact.phone)) {
      setError('Enter each emergency contact as a name and phone separated by |.')
      return
    }
    const record: PersonRecord = {
      id: person?.id ?? crypto.randomUUID(),
      kind: 'person',
      updatedAt: new Date().toISOString(),
      updatedBy: 'device',
      fullName: fullName.trim(),
      aliases: person?.aliases ?? [],
      dob: dob || undefined,
      relation: relation.trim(),
      bloodGroup: bloodGroup || undefined,
      allergies: allergies.split(/[,\n]/).map((item) => item.trim()).filter(Boolean),
      conditions: [
        ...(person?.conditions.filter((condition) => !condition.active) ?? []),
        ...conditions.split(/\r?\n/).map((name) => name.trim()).filter(Boolean).map((name) => ({ name, active: true })),
      ],
      emergencyContacts: parsedContacts,
    }
    try {
      await put(record)
      onSaved()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save this profile.')
    }
  }

  async function deletePerson() {
    if (!person || deleteName !== person.fullName) return
    await remove(person.id)
    onSaved()
  }

  return (
    <form onSubmit={save} className="mx-auto max-w-xl space-y-4 rounded-xl border border-border bg-surface p-5">
      <h1 className="text-2xl font-semibold">{person ? 'Edit person' : 'Add person'}</h1>
      <label className="block space-y-1">
        <span className="text-sm font-medium">Full name</span>
        <input value={fullName} onChange={(event) => setFullName(event.target.value)} className="min-h-touch w-full rounded-lg border border-border px-3" />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">Relation</span>
        <input value={relation} onChange={(event) => setRelation(event.target.value)} className="min-h-touch w-full rounded-lg border border-border px-3" />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">Date of birth</span>
        <input type="date" value={dob} onChange={(event) => setDob(event.target.value)} className="min-h-touch w-full rounded-lg border border-border px-3" />
      </label>
      <label className="block space-y-1"><span className="text-sm font-medium">Blood group</span><select aria-label="Blood group" value={bloodGroup} onChange={(event) => setBloodGroup(event.target.value)} className="min-h-touch w-full rounded-lg border px-3"><option value="">Not recorded</option>{['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'].map((group) => <option key={group}>{group}</option>)}</select></label>
      <label className="block space-y-1"><span className="text-sm font-medium">Allergies (comma or line separated)</span><textarea aria-label="Allergies" value={allergies} onChange={(event) => setAllergies(event.target.value)} className="min-h-20 w-full rounded-lg border px-3 py-2" /></label>
      <label className="block space-y-1"><span className="text-sm font-medium">Active conditions (one per line)</span><textarea aria-label="Active conditions" value={conditions} onChange={(event) => setConditions(event.target.value)} className="min-h-20 w-full rounded-lg border px-3 py-2" /></label>
      <label className="block space-y-1"><span className="text-sm font-medium">Emergency contacts (one per line: name | phone)</span><textarea aria-label="Emergency contacts" value={emergencyContacts} onChange={(event) => setEmergencyContacts(event.target.value)} className="min-h-20 w-full rounded-lg border px-3 py-2" /></label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-3">
        <Button type="submit">Save person</Button>
        <Button type="button" variant="secondary" onClick={onCancelled}>Cancel</Button>
      </div>
      {person && (
        <div className="space-y-2 border-t border-border pt-4">
          <p className="text-sm">Type {person.fullName} to delete</p>
          <input aria-label="Delete confirmation" value={deleteName} onChange={(event) => setDeleteName(event.target.value)} className="min-h-touch w-full rounded-lg border border-border px-3" />
          <Button type="button" variant="secondary" disabled={deleteName !== person.fullName} onClick={deletePerson}>Delete person</Button>
        </div>
      )}
    </form>
  )
}
