import JSZip from 'jszip'
import { listBlobPaths, getBlob } from '../../store/db'
import { Button } from '../../ui/Button'

export function BackupScreen() {
  async function exportBackup() {
    const zip = new JSZip()
    for (const path of await listBlobPaths()) {
      if (path.startsWith('data/')) {
        const blob = await getBlob(path)
        if (blob) zip.file(path, blob)
      }
    }
    const archive = await zip.generateAsync({ type: 'blob' })
    const url = URL.createObjectURL(archive)
    const link = document.createElement('a')
    link.href = url
    link.download = 'familycare-encrypted-backup.zip'
    link.click()
    URL.revokeObjectURL(url)
  }
  return (
    <section className="space-y-4 rounded-xl border border-border bg-surface p-5">
      <h1 className="text-2xl font-semibold">Encrypted backup</h1>
      <p className="text-muted">Exported files remain encrypted and require the Vault Key and passphrase.</p>
      <Button type="button" onClick={exportBackup}>Export encrypted backup</Button>
    </section>
  )
}
