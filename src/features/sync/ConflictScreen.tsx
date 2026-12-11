import { useState } from 'react'
import type { SyncConflict } from '../../store/vaultSync'
import { Button } from '../../ui/Button'

interface ConflictScreenProps {
  conflicts: SyncConflict[]
  onChoose: (conflict: SyncConflict, choice: 'mine' | 'theirs') => Promise<void>
}

export function ConflictScreen({ conflicts, onChoose }: ConflictScreenProps) {
  const [choices, setChoices] = useState<Record<string, 'mine' | 'theirs'>>({})

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold">Sync conflict</h1>
      <p className="text-muted">Nothing was overwritten. Review both versions and confirm which one to keep.</p>
      {conflicts.length === 0 && <p role="status">No unresolved conflicts.</p>}
      {conflicts.map((conflict) => {
        const choice = choices[conflict.path]
        return (
          <article key={conflict.path} className="space-y-3 rounded-xl border border-border bg-surface p-4">
            <h2 className="font-semibold">Record: {conflict.path}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <section className="min-w-0">
                <h3 className="font-medium">My version</h3>
                <pre tabIndex={0} className="max-h-64 overflow-auto whitespace-pre-wrap break-words text-sm">{JSON.stringify(conflict.mine, null, 2)}</pre>
              </section>
              <section className="min-w-0">
                <h3 className="font-medium">Other device version</h3>
                <pre tabIndex={0} className="max-h-64 overflow-auto whitespace-pre-wrap break-words text-sm">{JSON.stringify(conflict.theirs, null, 2)}</pre>
              </section>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant={choice === 'mine' ? 'primary' : 'secondary'} onClick={() => setChoices((current) => ({ ...current, [conflict.path]: 'mine' }))}>Keep mine</Button>
              <Button type="button" variant={choice === 'theirs' ? 'primary' : 'secondary'} onClick={() => setChoices((current) => ({ ...current, [conflict.path]: 'theirs' }))}>Use other device</Button>
              {choice && <Button type="button" onClick={() => void onChoose(conflict, choice)}>Confirm {choice}</Button>}
            </div>
          </article>
        )
      })}
    </section>
  )
}
