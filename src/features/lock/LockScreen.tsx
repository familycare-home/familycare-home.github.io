import { useEffect, useState, type FormEvent } from 'react'
import { fromB64 } from '../../core/bytes'
import { importVaultKey, unlock, type LockedBox } from '../../core/crypto'
import { getDevice } from '../../store/db'
import { unlockSession } from '../../store/session'
import { Button } from '../../ui/Button'

interface LockScreenProps {
  onUnlocked: () => void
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
        onSubmit={openVault}
      >
        <div>
          <h1 className="text-2xl font-semibold">FamilyCare</h1>
          <p className="mt-2 text-sm text-muted">
            {box ? 'Enter your verified passphrase to unlock.' : 'Choose a verified access path.'}
          </p>
        </div>
        {!box && (
          <div className="grid gap-3">
            <Button type="button" onClick={() => { window.location.hash = '#/join' }}>Join with invite</Button>
            <Button type="button" variant="secondary" onClick={() => { window.location.hash = '#/recover' }}>Recover</Button>
            <Button type="button" variant="secondary" onClick={() => { window.location.hash = '#/owner/setup' }}>Owner setup</Button>
          </div>
        )}
        {box && (
          <>
            <label className="block space-y-2">
              <span className="text-sm font-medium">Passphrase</span>
              <input
                type={showPassphrase ? 'text' : 'password'}
                value={passphrase}
                onChange={(event) => setPassphrase(event.target.value)}
                className="min-h-touch w-full rounded-lg border border-border bg-off-white px-3 text-primary"
                autoComplete="current-password"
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
          </>
        )}
        {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
        {box && (
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? 'Please wait...' : 'Unlock'}
          </Button>
        )}
      </form>
    </main>
  )
}
