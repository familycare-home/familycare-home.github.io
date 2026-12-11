import { useState, type FormEvent } from 'react'
import { fromB64, fromB64Url } from '../../core/bytes'
import { importVaultKey, lock, unlock, type LockedBox } from '../../core/crypto'
import { setDevice, setMeta } from '../../store/db'
import { unlockSession } from '../../store/session'
import { Button } from '../../ui/Button'
import { validatePassphrase } from '../../core/passphrase'
import { verifyInvite } from './invite'
import { GitHubStore } from '../../store/sync'
import { pull } from '../../store/pull'

export function JoinScreen({ onUnlocked }: { onUnlocked?: () => void }) {
  const [code, setCode] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [message, setMessage] = useState('')

  async function join(event: FormEvent) {
    event.preventDefault()
    try {
      const hash = window.location.hash
      const encoded = hash.split('/join/')[1]
      if (!encoded) throw new Error('Invite link is missing.')
      const box = JSON.parse(new TextDecoder().decode(fromB64Url(encoded))) as LockedBox
      const secrets = await unlock(box, code)
      await verifyInvite(secrets)
      const passphraseError = validatePassphrase(passphrase)
      if (passphraseError) throw new Error(passphraseError)
      const store = new GitHubStore({
        owner: secrets.owner,
        repo: secrets.repo,
        branch: 'main',
        token: secrets.token,
      })
      const { snapshot } = await pull(store)
      await setMeta('syncSnapshot', snapshot)
      const key = await importVaultKey(fromB64(secrets.vaultKey))
      await setDevice(await lock(secrets, passphrase))
      unlockSession(key, secrets)
      onUnlocked?.()
      setMessage('Joined with encrypted invite.')
      window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Invite could not be verified.')
    }
  }

  return (
    <form onSubmit={join} className="mx-auto max-w-md space-y-4 rounded-xl border border-border bg-surface p-5">
      <h1 className="text-2xl font-semibold">Join FamilyCare</h1>
      <label className="block space-y-1"><span>Six-word code</span><input value={code} onChange={(event) => setCode(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
      <label className="block space-y-1"><span>New passphrase</span><input type="password" value={passphrase} onChange={(event) => setPassphrase(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
      <Button type="submit">Join vault</Button>
      {message && <p role="status">{message}</p>}
    </form>
  )
}
