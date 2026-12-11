import { useState } from 'react'
import { Button } from '../../ui/Button'

interface ConflictScreenProps {
  mine: unknown
  theirs: unknown
  onChoose: (choice: 'mine' | 'theirs') => void
}

export function ConflictScreen({ mine, theirs, onChoose }: ConflictScreenProps) {
  const [choice, setChoice] = useState<'mine' | 'theirs'>()
  return (
    <section className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-semibold">Sync conflict</h1>
      <p className="text-muted">This file changed in two places. Nothing was overwritten.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <article className="rounded-xl border border-border bg-surface p-4">
          <h2 className="font-semibold">My version</h2>
          <pre className="max-h-48 overflow-auto text-sm">{JSON.stringify(mine, null, 2)}</pre>
        </article>
        <article className="rounded-xl border border-border bg-surface p-4">
          <h2 className="font-semibold">Their version</h2>
          <pre className="max-h-48 overflow-auto text-sm">{JSON.stringify(theirs, null, 2)}</pre>
        </article>
      </div>
      <div className="flex gap-3">
        <Button type="button" onClick={() => setChoice('mine')}>Choose mine</Button>
        <Button type="button" variant="secondary" onClick={() => setChoice('theirs')}>Choose theirs</Button>
      </div>
      {choice && <Button type="button" onClick={() => onChoose(choice)}>Confirm {choice}</Button>}
    </section>
  )
}
