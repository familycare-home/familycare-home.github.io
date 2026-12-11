import { useState } from 'react'
import type { NewPersonCandidate } from '../../ingest/newPerson'
import type { PersonRecord } from '../../core/types'
import { put } from '../../store/repo'
import { get } from '../../store/repo'
import { listBlobPaths } from '../../store/db'
import { Button } from '../../ui/Button'

interface NewPersonPromptProps {
  candidate: NewPersonCandidate
  onDone: () => void
}

export function NewPersonPrompt({ candidate, onDone }: NewPersonPromptProps) {
  const [fullName, setFullName] = useState(candidate.name)
  const [dob, setDob] = useState(candidate.dob ?? '')
  const [sex, setSex] = useState<'F' | 'M' | 'X' | ''>(candidate.sex ?? '')
  const [existingAlias, setExistingAlias] = useState('')

  async function createProfile() {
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
    onDone()
  }

  async function saveAlias() {
    if (!existingAlias.trim()) return
    const paths = await listBlobPaths()
    for (const path of paths) {
      if (!path.startsWith('data/r/')) continue
      const id = path.slice(7, -4)
      const person = await get<PersonRecord>(id)
      if (person?.kind === 'person' && person.fullName.toLowerCase() === existingAlias.trim().toLowerCase()) {
        await put({ ...person, aliases: [...person.aliases, candidate.name] })
        break
      }
    }
    onDone()
  }

  return (
    <section className="max-w-xl space-y-4 rounded-xl border border-border bg-surface p-5">
      <h1 className="text-2xl font-semibold">New person found</h1>
      <label className="block space-y-1"><span>Name</span><input value={fullName} onChange={(event) => setFullName(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
      <label className="block space-y-1"><span>Date of birth</span><input type="date" value={dob} onChange={(event) => setDob(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
      <label className="block space-y-1"><span>Sex</span><select value={sex} onChange={(event) => setSex(event.target.value as 'F' | 'M' | 'X')} className="min-h-touch w-full rounded-lg border px-3"><option value="">Unknown</option><option value="F">Female</option><option value="M">Male</option><option value="X">X</option></select></label>
      <p className="text-sm text-muted">{candidate.fileIds.length} file(s) share this name.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={createProfile}>Create profile</Button>
        <Button type="button" variant="secondary" onClick={onDone}>Skip</Button>
      </div>
      <label className="block space-y-1"><span>This is an existing person (full name)</span><input value={existingAlias} onChange={(event) => setExistingAlias(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
      <Button type="button" variant="secondary" onClick={saveAlias} disabled={!existingAlias.trim()}>Save as an alias</Button>
    </section>
  )
}
