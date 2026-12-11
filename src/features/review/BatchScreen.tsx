import { useState } from 'react'
import { groupBatchFiles, type BatchFile } from '../../ingest/batch'
import { Button } from '../../ui/Button'

export function BatchScreen({ initialFiles = [] }: { initialFiles?: BatchFile[] }) {
  const [files, setFiles] = useState(initialFiles)
  const groups = groupBatchFiles(files)

  function confirmAll(groupName: string) {
    setFiles((current) => current.filter((file) =>
      (file.personName?.trim() || 'Uncertain') !== groupName,
    ))
  }

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Batch review</h1>
      {groups.map((group) => (
        <article key={group.personName} className="rounded-xl border border-border bg-surface p-4">
          <h2 className="font-semibold">{group.personName}</h2>
          <ul className="mt-2 list-disc pl-5">
            {group.files.map((file) => <li key={file.id}>{file.name}</li>)}
          </ul>
          {group.highConfidence ? (
            <Button type="button" className="mt-3" onClick={() => confirmAll(group.personName)}>Confirm all</Button>
          ) : (
            <p className="mt-3 text-sm text-amber-700">Uncertain files go to Review Inbox.</p>
          )}
        </article>
      ))}
    </section>
  )
}
