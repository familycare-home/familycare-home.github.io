import { useEffect, useState } from 'react'
import type { PersonRecord, PolicyRecord, VaultRecord } from '../../core/types'
import { get } from '../../store/repo'
import { listBlobPaths } from '../../store/db'
import { Card } from '../../ui/Card'
import { getPolicyReminders, policyReminderCalendar } from '../insurance/reminders'
import { Button } from '../../ui/Button'
import { getSecrets } from '../../store/session'

export function HomeScreen() {
  const [people, setPeople] = useState<PersonRecord[]>([])
  const [policies, setPolicies] = useState<PolicyRecord[]>([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    void (async () => {
      const paths = await listBlobPaths()
      const ids = paths
        .filter((path) => path.startsWith('data/r/') && path.endsWith('.enc'))
        .map((path) => path.slice('data/r/'.length, -'.enc'.length))
      const records = await Promise.all(ids.map((id) => get<VaultRecord>(id)))
      if (!active) return
      setPeople(records.filter((record): record is PersonRecord => !!record && !record.deleted && record.kind === 'person'))
      setPolicies(records.filter((record): record is PolicyRecord => !!record && !record.deleted && record.kind === 'policy'))
    })().catch((error: unknown) => {
      if (active) setMessage(error instanceof Error ? error.message : 'Could not load family records.')
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [])

  const reminders = getPolicyReminders(policies, new Date().toISOString().slice(0, 10))

  function downloadCalendar() {
    const blob = new Blob([policyReminderCalendar(reminders)], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'familycare-reminders.ics'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">FamilyCare</h1>
      {message && <p role="alert">{message}</p>}
      {loading ? (
        <div role="status" aria-label="Loading family records" aria-busy="true" className="space-y-3">
          <div className="h-28 animate-pulse rounded-xl border border-border bg-surface" />
          <div className="h-24 animate-pulse rounded-xl border border-border bg-surface" />
        </div>
      ) : <Card>
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Insurance reminders</h2>
          {reminders.length
            ? <ul className="list-disc space-y-1 pl-5">{reminders.map((reminder) => <li key={`${reminder.policyId}-${reminder.kind}`}>{reminder.insurer} — {reminder.planName}: {reminder.kind} on {reminder.date}</li>)}</ul>
            : <p className="text-muted">No policy renewals or premium payments due in the next 45 days.</p>}
          {reminders.length > 0 && <Button type="button" onClick={downloadCalendar}>Download reminders (.ics)</Button>}
        </div>
      </Card>}
      {!loading && !message && people.length === 0 ? (
        <Card>
          <p className="text-muted">No family profiles yet.</p>
          {getSecrets()?.role === 'editor' && <a className="mt-3 inline-flex min-h-touch items-center font-semibold text-primary" href="#/person/new">Add a person</a>}
        </Card>
      ) : !loading && !message && (
        <div className="grid gap-3 sm:grid-cols-2">
          {people.map((person) => (
            <a key={person.id} href={`#/person/${person.id}`}>
              <Card>
                <h2 className="text-lg font-semibold">{person.fullName}</h2>
                <p className="text-muted">{person.relation}</p>
              </Card>
            </a>
          ))}
        </div>
      )}
    </section>
  )
}
