import { useEffect, useState, type FormEvent } from 'react'
import { fromB64, toB64 } from '../../core/bytes'
import {
  importVaultKey,
  lock as lockBox,
  newVaultKeyBytes,
  unlock,
  type LockedBox,
  type Secrets,
} from '../../core/crypto'
import { getDevice, persistStorage, setDevice } from '../../store/db'
import { unlockSession } from '../../store/session'
import { Button } from '../../ui/Button'
import { suggestPassphrase, validatePassphrase } from '../../core/passphrase'

interface LockScreenProps {
  onUnlocked: () => void
}

const firstRunSecrets: Secrets = {
  vaultKey: '',
  token: '',
  owner: '',
  repo: '',
  role: 'editor',
  memberName: '',
}

export function LockScreen({ onUnlocked }: LockScreenProps) {
  const [box, setBox] = useState<LockedBox | undefined>()
  const [loaded, setLoaded] = useState(false)
  const [passphrase, setPassphrase] = useState('')
  const [showPassphrase, setShowPassphrase] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [failures, setFailures] = useState(0)

  useEffect(() => {
    void getDevice<LockedBox>().then((saved) => {
      setBox(saved)
      setLoaded(true)
    })
  }, [])

  async function createVault(event: FormEvent) {
    event.preventDefault()
    const ruleError = validatePassphrase(passphrase)
    if (ruleError) {
      setError(ruleError)
      return
    }
    setBusy(true)
    setError('')
    try {
      const rawKey = newVaultKeyBytes()
      const key = await importVaultKey(rawKey)
      const secrets = { ...firstRunSecrets, vaultKey: toB64(rawKey) }
      const saved = await lockBox(secrets, passphrase)
      await setDevice(saved)
      await persistStorage()
      unlockSession(key, secrets)
      onUnlocked()
    } catch {
      setError('Could not create the vault.')
    } finally {
      setBusy(false)
    }
  }

  async function openVault(event: FormEvent) {
    event.preventDefault()
    if (!box) return
    setBusy(true)
    setError('')
    try {
      const secrets = await unlock(box, passphrase)
      const key = await importVaultKey(fromB64(secrets.vaultKey))
      unlockSession(key, secrets)
      setFailures(0)
      onUnlocked()
    } catch {
      const next = failures + 1
      setFailures(next)
      setError('Wrong passphrase.')
      if (next >= 3) {
        await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** (next - 3)))
      }
    } finally {
      setBusy(false)
    }
  }

  if (!loaded) return <main className="p-6 text-primary">Loading vault...</main>

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-8">
      <form
        className="w-full space-y-5 rounded-xl border border-border bg-surface p-6"
        onSubmit={box ? openVault : createVault}
      >
        <div>
          <h1 className="text-2xl font-semibold">FamilyCare</h1>
          <p className="mt-2 text-sm text-muted">
            {box ? 'Enter your passphrase to unlock.' : 'Create a passphrase for this vault.'}
          </p>
        </div>
        <label className="block space-y-2">
          <span className="text-sm font-medium">Passphrase</span>
          <input
            type={showPassphrase ? 'text' : 'password'}
            value={passphrase}
            onChange={(event) => setPassphrase(event.target.value)}
            className="min-h-touch w-full rounded-lg border border-border bg-off-white px-3 text-primary"
            autoComplete={box ? 'current-password' : 'new-password'}
            required
          />
        </label>
        <button
          type="button"
          onClick={() => setShowPassphrase((current) => !current)}
          className="min-h-touch text-sm font-medium text-primary"
        >
          {showPassphrase ? 'Hide' : 'Show'} passphrase
        </button>
        {!box && (
          <button
            type="button"
            onClick={() => setPassphrase(suggestPassphrase())}
            className="min-h-touch block text-sm font-medium text-primary"
          >
            Suggest a 5-word passphrase
          </button>
        )}
        {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? 'Please wait...' : box ? 'Unlock' : 'Create vault'}
        </Button>
      </form>
    </main>
  )
}
