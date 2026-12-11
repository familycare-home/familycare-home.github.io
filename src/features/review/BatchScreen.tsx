import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { groupBatchFiles, type BatchFile, type BatchGroup } from '../../ingest/batch'
import { confirmBatchGroup, loadReviewWorkspace } from '../../ingest/reviewWorkspace'
import { Button } from '../../ui/Button'

export function BatchScreen() {
  const [files, setFiles] = useState<BatchFile[]>([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void loadReviewWorkspace()
      .then(({ batchFiles }) => setFiles(batchFiles))
      .catch(() => setMessage('Could not load the upload batch. Unlock and try again.'))
      .finally(() => setLoading(false))
  }, [])

  async function confirmAll(group: BatchGroup) {
    try {
      await confirmBatchGroup(group.files)
      const confirmed = new Set(group.files.map((file) => file.id))
      setFiles((current) => current.filter((file) => !confirmed.has(file.id)))
      setMessage(`${group.files.length} file(s) confirmed for ${group.personName}.`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not confirm this group.')
    }
  }

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Batch review</h1>
      {message && <p role="status" aria-live="polite" className="screen-feedback">{message}</p>}
      {loading && (
        <div role="status" aria-label="Loading uploaded files" aria-busy="true" className="space-y-3">
          <div className="h-24 animate-pulse rounded-xl border border-border bg-surface" />
          <div className="h-24 animate-pulse rounded-xl border border-border bg-surface" />
        </div>
      )}
      {!loading && files.length === 0 && <p className="text-muted">No files are waiting in this batch.</p>}
      {files.length > 0 && <div className="space-y-4">
        {groupBatchFiles(files).map((group) => (
        <article key={group.personId ?? group.personName} className="rounded-xl border border-border bg-surface p-4">
          <h2 className="font-semibold">{group.personName}</h2>
          <ul className="mt-2 list-disc pl-5">
            {group.files.map((file) => <li key={file.id}>{file.name}</li>)}
          </ul>
          {group.highConfidence ? (
            <Button type="button" className="mt-3" onClick={() => void confirmAll(group)}>Confirm all</Button>
          ) : (
            <p className="mt-3 text-sm text-amber-700">
              Uncertain files go to <Link className="underline" to="/review">Review Inbox</Link>.
            </p>
          )}
        </article>
        ))}
      </div>}
    </section>
  )
}
