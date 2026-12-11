import { useState } from 'react'
import type { DocumentRecord } from '../../core/types'
import { put, remove } from '../../store/repo'
import { Button } from '../../ui/Button'

export function ReviewInbox({ documents }: { documents: DocumentRecord[] }) {
  const [index, setIndex] = useState(0)
  const [personId, setPersonId] = useState(documents[index]?.personId ?? '')
  const [title, setTitle] = useState(documents[index]?.title ?? '')
  const document = documents[index]
  if (!document) return <p className="text-muted">Review inbox is empty.</p>

  async function confirm() {
    if (!document) return
    const filed: DocumentRecord = {
      ...document,
      kind: 'document',
      personId: personId || null,
      title,
      status: 'filed',
    }
    await put(filed)
    setIndex((current) => current + 1)
  }

  async function deleteDocument() {
    if (!document) return
    await remove(document.id)
    setIndex((current) => current + 1)
  }

  return (
    <section className="grid gap-4 md:grid-cols-2">
      <div className="rounded-xl border border-border bg-surface p-4">
        <p className="text-sm text-muted">Original file preview</p>
        <p className="mt-2 font-medium">{document.file.name}</p>
      </div>
      <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
        <h1 className="text-xl font-semibold">Review document</h1>
        <label className="block space-y-1"><span>Person</span><input value={personId} onChange={(event) => setPersonId(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
        <label className="block space-y-1"><span>Title</span><input value={title} onChange={(event) => setTitle(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
        {document.personId === null && <p className="text-sm text-amber-700">Person is not confirmed.</p>}
        <div className="flex gap-2">
          <Button type="button" onClick={confirm} disabled={!personId}>Confirm</Button>
          <Button type="button" variant="secondary" onClick={() => setIndex((current) => current + 1)}>Skip</Button>
          <Button type="button" variant="secondary" onClick={deleteDocument}>Delete</Button>
        </div>
      </div>
    </section>
  )
}
