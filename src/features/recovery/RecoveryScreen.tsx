import { useState, type FormEvent } from 'react'
import { toB64 } from '../../core/bytes'
import { fromRecoveryKey, importVaultKey, lock, open, type Secrets } from '../../core/crypto'
import { FAMILY_OWNER, FAMILY_REPO } from '../../core/family'
import { persistStorage, setDevice } from '../../store/db'
import { unlockSession } from '../../store/session'
import { testConnection } from '../setup/setup'
import { GitHubStore } from '../../store/sync'
import { Button } from '../../ui/Button'
import { validatePassphrase } from '../../core/passphrase'

export function RecoveryScreen({ onUnlocked }: { onUnlocked?: () => void }) {
  const [recoveryKey, setRecoveryKey] = useState('')
  const [token, setToken] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [message, setMessage] = useState('')

  async function recover(event: FormEvent) {
    event.preventDefault()
    setMessage('')
    const passphraseError = validatePassphrase(passphrase)
    if (passphraseError) {
      setMessage(passphraseError)
      return
    }
    try {
      await testConnection(token)
      const rawVaultKey = await fromRecoveryKey(recoveryKey)
      const vaultKey = await importVaultKey(rawVaultKey)
      const store = new GitHubStore({
        owner: FAMILY_OWNER,
        repo: FAMILY_REPO,
        branch: 'main',
        token,
      })
      const snapshot = await store.snapshot()
      const record = [...snapshot.files.entries()].find(([path]) => path.startsWith('data/r/'))
      if (!record) throw new Error('No vault records were found to verify.')
      const encrypted = await store.readBlob(record[1])
      await open(vaultKey, record[0], encrypted)
      const secrets: Secrets = {
        vaultKey: toB64(rawVaultKey),
        token,
        owner: FAMILY_OWNER,
        repo: FAMILY_REPO,
        role: 'editor',
        memberName: 'Owner',
      }
      await setDevice(await lock(secrets, passphrase))
      await persistStorage()
      unlockSession(vaultKey, secrets)
      onUnlocked?.()
      setMessage('Recovery verified.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Recovery failed.')
    }
  }

  return (
    <form onSubmit={recover} className="mx-auto max-w-xl space-y-4 rounded-xl border border-border bg-surface p-5">
      <h1 className="text-2xl font-semibold">Recover vault</h1>
      <p className="text-sm text-muted">Vault: {FAMILY_OWNER}/{FAMILY_REPO}</p>
      <label className="block space-y-1"><span>Recovery key</span><input value={recoveryKey} onChange={(event) => setRecoveryKey(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" required /></label>
      <label className="block space-y-1"><span>Fine-grained token</span><input type="password" value={token} onChange={(event) => setToken(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" required /></label>
      <label className="block space-y-1"><span>New passphrase</span><input type="password" value={passphrase} onChange={(event) => setPassphrase(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" required /></label>
      {message && <p role="alert">{message}</p>}
      <Button type="submit">Recover</Button>
    </form>
  )
}
