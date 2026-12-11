import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { PersonRecord } from '../../core/types'
import type { NewPersonCandidate } from '../../ingest/newPerson'
import { loadReviewWorkspace } from '../../ingest/reviewWorkspace'
import { Button } from '../../ui/Button'
import { NewPersonPrompt } from './NewPersonPrompt'

export function NewPersonQueue() {
  const [candidates, setCandidates] = useState<NewPersonCandidate[]>([])
  const [people, setPeople] = useState<PersonRecord[]>([])
  const [index, setIndex] = useState(0)
  const [message, setMessage] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    void loadReviewWorkspace()
      .then((workspace) => {
        setCandidates(workspace.candidates)
        setPeople(workspace.people)
      })
      .catch(() => setMessage('Could not load upload results. Unlock and try again.'))
  }, [])

  if (message) return <p role="alert">{message}</p>
  const candidate = candidates[index]
  if (!candidate) {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold">New person review</h1>
        <p>{candidates.length ? 'All new-person candidates are handled.' : 'No new people were detected.'}</p>
        <Button type="button" onClick={() => navigate('/batch')}>Continue to batch review</Button>
        <p><Link className="underline" to="/review">Open Review Inbox</Link></p>
      </section>
    )
  }

  return (
    <NewPersonPrompt
      key={candidate.name}
      candidate={candidate}
      people={people}
      onDone={() => {
        void loadReviewWorkspace()
          .then(({ people: currentPeople }) => {
            setPeople(currentPeople)
            setIndex((current) => current + 1)
          })
          .catch(() => setMessage('The action succeeded, but the next review state could not be loaded.'))
      }}
    />
  )
}
