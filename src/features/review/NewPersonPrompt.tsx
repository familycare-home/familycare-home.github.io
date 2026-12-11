import { useState } from 'react'
import type { NewPersonCandidate } from '../../ingest/newPerson'
import type { PersonRecord } from '../../core/types'
import { fileDocumentsToPerson } from '../../ingest/reviewWorkspace'
import { put } from '../../store/repo'
import { Button } from '../../ui/Button'

interface NewPersonPromptProps {
  candidate: NewPersonCandidate
  people: PersonRecord[]
  onDone: () => void
}

export function NewPersonPrompt({ candidate, people, onDone }: NewPersonPromptProps) {
  const [fullName, setFullName] = useState(candidate.name)
  const [dob, setDob] = useState(candidate.dob ?? '')
  const [sex, setSex] = useState<'F' | 'M' | 'X' | ''>(candidate.sex ?? '')
  const [existingPersonId, setExistingPersonId] = useState('')
  const [message, setMessage] = useState('')

  async function createProfile() {
    try {
      const person: PersonRecord = {
        id: crypto.randomUUID(),
        kind: 'person',
        updatedAt: new Date().toISOString(),
        updatedBy: 'device',
        fullName,
        aliases: [],
        dob: dob || undefined,
        sex: sex || undefined,
        relation: 'Family',
        allergies: [],
        conditions: [],
        emergencyContacts: [],
      }
      await put(person)
      await fileDocumentsToPerson(candidate.fileIds, person.id)
      onDone()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not create this profile.')
    }
  }

  async function saveAlias() {
    const person = people.find((item) => item.id === existingPersonId)
    if (!person) return
    try {
      if (!person.aliases.some((alias) => alias.toLowerCase() === candidate.name.toLowerCase())) {
        await put({ ...person, aliases: [...person.aliases, candidate.name] })
      }
      await fileDocumentsToPerson(candidate.fileIds, person.id)
      onDone()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save this alias.')
    }
  }

  return (
    <section className="max-w-xl space-y-4 rounded-xl border border-border bg-surface p-5">
      <h1 className="text-2xl font-semibold">New person found</h1>
      <p>{candidate.name}</p>
      <label className="block space-y-1"><span>Profile name</span><input value={fullName} onChange={(event) => setFullName(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
      <label className="block space-y-1"><span>Date of birth</span><input type="date" value={dob} onChange={(event) => setDob(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
      <label className="block space-y-1"><span>Sex</span><select value={sex} onChange={(event) => setSex(event.target.value as 'F' | 'M' | 'X' | '')} className="min-h-touch w-full rounded-lg border px-3"><option value="">Unknown</option><option value="F">Female</option><option value="M">Male</option><option value="X">X</option></select></label>
      <p className="text-sm text-muted">{candidate.fileIds.length} file(s) share this name.</p>
      {!!candidate.sharedFileIds?.length && (
        <p className="text-sm text-amber-700">
          A policy file lists multiple people and will stay in Review Inbox until you choose where it belongs.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => void createProfile()} disabled={!fullName.trim()}>Create profile</Button>
        <Button type="button" variant="secondary" onClick={onDone}>Skip</Button>
      </div>
      <label className="block space-y-1">
        <span>This is an existing person</span>
        <select value={existingPersonId} onChange={(event) => setExistingPersonId(event.target.value)} className="min-h-touch w-full rounded-lg border px-3">
          <option value="">Choose an existing person</option>
          {people.map((person) => <option key={person.id} value={person.id}>{person.fullName}</option>)}
        </select>
      </label>
      <Button type="button" variant="secondary" onClick={() => void saveAlias()} disabled={!existingPersonId}>Save as an alias</Button>
      {message && <p role="alert">{message}</p>}
    </section>
  )
}
