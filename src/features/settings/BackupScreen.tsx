import { useState } from 'react'
import { Button } from '../../ui/Button'
import { getSecrets } from '../../store/session'
import { exportEncryptedBackup, restoreEncryptedBackup } from '../../store/backup'

export function BackupScreen() {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function exportBackup() {
    setMessage('')
    setError('')
    try {
      const archive = await exportEncryptedBackup()
      const url = URL.createObjectURL(archive)
      const link = document.createElement('a')
      link.href = url
      link.download = 'familycare-encrypted-backup.zip'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setMessage('Encrypted backup downloaded.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not export the encrypted backup.')
    }
  }

  async function restoreBackup(file?: File) {
    setMessage('')
    setError('')
    if (!file) return
    try {
      const restored = await restoreEncryptedBackup(await file.arrayBuffer())
      setMessage(`${restored} encrypted file(s) restored. Existing local files were kept.`)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not restore the encrypted backup.')
    }
  }

  const canEdit = getSecrets()?.role === 'editor'

  return (
    <section className="space-y-4 rounded-xl border border-border bg-surface p-5">
      <h1 className="text-2xl font-semibold">Encrypted backup</h1>
      <p className="text-muted">Exported files remain encrypted and require the matching Vault Key and passphrase. Restore validates every encrypted file before adding missing files; existing local data is never overwritten.</p>
      <Button type="button" onClick={() => void exportBackup()}>Export encrypted backup</Button>
      <label className="block space-y-2">
        <span className="font-medium">Restore encrypted backup</span>
        <input aria-label="Choose encrypted backup" type="file" accept=".zip,application/zip" disabled={!canEdit} onChange={(event) => void restoreBackup(event.target.files?.[0])} />
      </label>
      {!canEdit && <p className="text-muted">Viewer access cannot restore data.</p>}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
