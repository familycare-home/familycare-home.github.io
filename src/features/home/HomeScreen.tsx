import { useEffect, useState } from 'react'
import type { PersonRecord } from '../../core/types'
import { get } from '../../store/repo'
import { listBlobPaths } from '../../store/db'
import { Card } from '../../ui/Card'

export function HomeScreen() {
  const [people, setPeople] = useState<PersonRecord[]>([])

  useEffect(() => {
    void (async () => {
      const paths = await listBlobPaths()
      const ids = paths
        .filter((path) => path.startsWith('data/r/') && path.endsWith('.enc'))
        .map((path) => path.slice('data/r/'.length, -'.enc'.length))
      const records = await Promise.all(ids.map((id) => get<PersonRecord>(id)))
      setPeople(records.filter((record): record is PersonRecord => !!record && record.kind === 'person'))
    })()
  }, [])

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">FamilyCare</h1>
      {people.length === 0 ? (
        <Card>
          <p className="text-muted">No family profiles yet.</p>
          <a className="mt-3 inline-flex min-h-touch items-center font-semibold text-primary" href="#/add">Add a person</a>
        </Card>
      ) : (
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
