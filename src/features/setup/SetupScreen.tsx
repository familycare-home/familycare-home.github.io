import { useState, type FormEvent } from 'react'
import { toB64 } from '../../core/bytes'
import { importVaultKey, lock as lockBox, newVaultKeyBytes, type Secrets } from '../../core/crypto'
import { persistStorage, setDevice, setMeta } from '../../store/db'
import { unlockSession } from '../../store/session'
import { initializeOwnerVault } from './setup'
import { Button } from '../../ui/Button'
import { validatePassphrase } from '../../core/passphrase'
import { FAMILY_OWNER, FAMILY_REPO } from '../../core/family'

export function SetupScreen({ onUnlocked }: { onUnlocked?: () => void }) {
  const [token, setToken] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [message, setMessage] = useState('')

  async function save(event: FormEvent) {
    event.preventDefault()
    setMessage('')
    const passphraseError = validatePassphrase(passphrase)
    if (passphraseError) {
      setMessage(passphraseError)
      return
    }
    try {
      const snapshot = await initializeOwnerVault(token)
      const rawKey = newVaultKeyBytes()
      const vaultKey = await importVaultKey(rawKey)
      const secrets: Secrets = {
        vaultKey: toB64(rawKey),
        token,
        owner: FAMILY_OWNER,
        repo: FAMILY_REPO,
        role: 'editor',
        memberName: 'Owner',
      }
      const saved = await lockBox(secrets, passphrase)
      await setDevice(saved)
      await setMeta('syncSnapshot', snapshot)
      await persistStorage()
      unlockSession(vaultKey, secrets)
      setMessage('Private repository connected.')
      onUnlocked?.()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save setup.')
    }
  }

  return (
    <form onSubmit={save} className="mx-auto max-w-xl space-y-4 rounded-xl border border-border bg-surface p-5">
      <h1 className="text-2xl font-semibold">Owner setup</h1>
      <p className="text-sm text-muted">Vault: {FAMILY_OWNER}/{FAMILY_REPO}</p>
      <label className="block space-y-1"><span>Fine-grained token</span><input type="password" value={token} onChange={(event) => setToken(event.target.value)} className="min-h-touch w-full rounded-lg border border-border px-3" required /></label>
      <label className="block space-y-1"><span>Confirm passphrase</span><input type="password" value={passphrase} onChange={(event) => setPassphrase(event.target.value)} className="min-h-touch w-full rounded-lg border border-border px-3" required /></label>
      {message && <p role="alert">{message}</p>}
      <Button type="submit">Test and save</Button>
    </form>
  )
}
