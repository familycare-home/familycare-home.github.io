import { useEffect, useState } from 'react'
import type { DocumentRecord, PersonRecord } from '../../core/types'
import { loadReviewWorkspace } from '../../ingest/reviewWorkspace'
import { put, remove } from '../../store/repo'
import { Button } from '../../ui/Button'

export function ReviewInbox() {
  const [documents, setDocuments] = useState<DocumentRecord[]>([])
  const [people, setPeople] = useState<PersonRecord[]>([])
  const [index, setIndex] = useState(0)
  const [personId, setPersonId] = useState('')
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    void loadReviewWorkspace()
      .then(({ documents: pending, people: availablePeople }) => {
        setDocuments(pending)
        setPeople(availablePeople)
        setPersonId(pending[0]?.personId ?? '')
        setTitle(pending[0]?.title ?? '')
      })
      .catch(() => setMessage('Could not load the Review Inbox. Unlock and try again.'))
  }, [])

  const document = documents[index]

  useEffect(() => {
    setPersonId(document?.personId ?? '')
    setTitle(document?.title ?? '')
  }, [document?.id, document?.personId, document?.title])

  async function confirm() {
    if (!document || !personId) return
    try {
      await put({ ...document, personId, title, status: 'filed' })
      setIndex((current) => current + 1)
      setMessage('Document confirmed and filed.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save this document.')
    }
  }

  async function deleteDocument() {
    if (!document) return
    try {
      await remove(document.id)
      setIndex((current) => current + 1)
      setMessage('Document record deleted.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not delete this document.')
    }
  }

  if (!document) {
    return (
      <section className="space-y-3">
        <h1 className="text-2xl font-semibold">Review Inbox</h1>
        {message && <p role="status">{message}</p>}
        {!message && <p className="text-muted">Review inbox is empty.</p>}
      </section>
    )
  }

  return (
    <section className="grid gap-4 md:grid-cols-2">
      <div className="rounded-xl border border-border bg-surface p-4">
        <p className="text-sm text-muted">Original file preview</p>
        <p className="mt-2 font-medium">{document.file.name}</p>
        <p className="mt-2 whitespace-pre-wrap text-sm">{document.text}</p>
      </div>
      <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
        <h1 className="text-xl font-semibold">Review document</h1>
        <label className="block space-y-1">
          <span>Person</span>
          <select value={personId} onChange={(event) => setPersonId(event.target.value)} className="min-h-touch w-full rounded-lg border px-3">
            <option value="">Choose a person</option>
            {people.map((person) => <option key={person.id} value={person.id}>{person.fullName}</option>)}
          </select>
        </label>
        <label className="block space-y-1"><span>Title</span><input value={title} onChange={(event) => setTitle(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
        <p className="text-sm text-amber-700">Nothing is filed until you confirm.</p>
        {message && <p role="status">{message}</p>}
        <div className="flex gap-2">
          <Button type="button" onClick={() => void confirm()} disabled={!personId}>Confirm</Button>
          <Button type="button" variant="secondary" onClick={() => setIndex((current) => current + 1)}>Skip</Button>
          <Button type="button" variant="secondary" onClick={() => void deleteDocument()}>Delete</Button>
        </div>
      </div>
    </section>
  )
}
