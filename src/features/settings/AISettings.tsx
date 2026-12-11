import { useState } from 'react'
import { Button } from '../../ui/Button'

export function AISettings() {
  const [enabled, setEnabled] = useState(false)
  const [dataRetention, setDataRetention] = useState(false)
  return (
    <section className="space-y-4 rounded-xl border border-border bg-surface p-5">
      <h1 className="text-2xl font-semibold">Optional AI</h1>
      <label className="flex min-h-touch items-center gap-3"><input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />Enable optional AI extraction</label>
      <label className="flex min-h-touch items-center gap-3"><input type="checkbox" checked={dataRetention} onChange={(event) => setDataRetention(event.target.checked)} />I confirmed Zero Data Retention</label>
      <p className="text-sm text-muted">AI is off by default. Only redacted text is sent after review.</p>
      <Button type="button" disabled={!enabled || !dataRetention}>Save AI settings</Button>
    </section>
  )
}
