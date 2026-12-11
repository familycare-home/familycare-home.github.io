import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import type { PersonRecord } from '../../core/types'
import { get } from '../../store/repo'
import { Card } from '../../ui/Card'

export function PersonPage() {
  const { id } = useParams()
  const [person, setPerson] = useState<PersonRecord>()

  useEffect(() => {
    if (!id) return
    void get<PersonRecord>(id).then(setPerson)
  }, [id])

  if (!person) return <p className="text-muted">Loading person...</p>
  return (
    <section className="space-y-4">
      <Card>
        <h1 className="text-2xl font-semibold">{person.fullName}</h1>
        <p className="text-muted">{person.relation}</p>
        {person.bloodGroup && <p>Blood group: {person.bloodGroup}</p>}
        {person.allergies.length > 0 && <p>Allergies: {person.allergies.join(', ')}</p>}
      </Card>
      <Card>
        <h2 className="text-lg font-semibold">Timeline</h2>
        <p className="text-muted">No records yet.</p>
      </Card>
    </section>
  )
}
