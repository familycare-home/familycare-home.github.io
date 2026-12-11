import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import type { PersonRecord } from '../../core/types'
import { get } from '../../store/repo'
import { PersonForm } from './PersonForm'

export function PersonEditRoute() {
  const { id = '' } = useParams()
  const [person, setPerson] = useState<PersonRecord>()
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    void get<PersonRecord>(id).then((record) => {
      if (!record || record.kind !== 'person' || record.deleted) {
        throw new Error('This family profile could not be found.')
      }
      if (active) setPerson(record)
    }).catch((error: unknown) => {
      if (active) setMessage(error instanceof Error ? error.message : 'Could not load this family profile.')
    })
    return () => { active = false }
  }, [id])

  if (message) return <p role="alert">{message}</p>
  if (!person) return <p role="status">Loading person...</p>
  return (
    <PersonForm
      person={person}
      onSaved={() => { window.location.hash = `#/person/${person.id}` }}
      onCancelled={() => { window.location.hash = `#/person/${person.id}` }}
    />
  )
}
