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
  const [deleteName, setDeleteName] = useState('')
  const [error, setError] = useState('')

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!fullName.trim() || !relation.trim()) {
      setError('Name and relation are required.')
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
      bloodGroup: person?.bloodGroup,
      allergies: person?.allergies ?? [],
      conditions: person?.conditions ?? [],
      emergencyContacts: person?.emergencyContacts ?? [],
    }
    await put(record)
    onSaved()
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
