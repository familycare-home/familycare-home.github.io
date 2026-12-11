import { useState, type FormEvent } from 'react'
import { fromB64 } from '../../core/bytes'
import { lock as lockBox, unlock as unlockBox, type LockedBox, type Secrets } from '../../core/crypto'
import { getDevice, setDevice } from '../../store/db'
import { getSecrets, unlockSession } from '../../store/session'
import { testConnection } from './setup'
import { Button } from '../../ui/Button'

export function SetupScreen() {
  const current = getSecrets()
  const [owner, setOwner] = useState(current?.owner ?? '')
  const [repo, setRepo] = useState(current?.repo ?? '')
  const [token, setToken] = useState(current?.token ?? '')
  const [passphrase, setPassphrase] = useState('')
  const [message, setMessage] = useState('')

  async function save(event: FormEvent) {
    event.preventDefault()
    setMessage('')
    try {
      await testConnection(owner, repo, token)
      const oldBox = await getDevice()
      if (!oldBox) throw new Error('Vault box missing.')
      const secrets: Secrets = {
        vaultKey: current?.vaultKey ?? '',
        token,
        owner,
        repo,
        role: current?.role ?? 'editor',
        memberName: current?.memberName ?? '',
      }
      if (!secrets.vaultKey) throw new Error('Vault Key missing.')
      const unlocked = await unlockBox(oldBox as LockedBox, passphrase)
      if (!unlocked) throw new Error('Wrong passphrase.')
      const vaultKey = fromB64(secrets.vaultKey)
      const saved = await lockBox(secrets, passphrase)
      await setDevice(saved)
      unlockSession(await crypto.subtle.importKey('raw', vaultKey, 'AES-GCM', false, ['encrypt', 'decrypt']), secrets)
      setMessage('Private repository connected.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save setup.')
    }
  }

  return (
    <form onSubmit={save} className="mx-auto max-w-xl space-y-4 rounded-xl border border-border bg-surface p-5">
      <h1 className="text-2xl font-semibold">Setup vault repository</h1>
      <label className="block space-y-1"><span>Owner or organization</span><input value={owner} onChange={(event) => setOwner(event.target.value)} className="min-h-touch w-full rounded-lg border border-border px-3" required /></label>
      <label className="block space-y-1"><span>Repository</span><input value={repo} onChange={(event) => setRepo(event.target.value)} className="min-h-touch w-full rounded-lg border border-border px-3" required /></label>
      <label className="block space-y-1"><span>Fine-grained token</span><input type="password" value={token} onChange={(event) => setToken(event.target.value)} className="min-h-touch w-full rounded-lg border border-border px-3" required /></label>
      <label className="block space-y-1"><span>Confirm passphrase</span><input type="password" value={passphrase} onChange={(event) => setPassphrase(event.target.value)} className="min-h-touch w-full rounded-lg border border-border px-3" required /></label>
      {message && <p role="status">{message}</p>}
      <Button type="submit">Test and save</Button>
    </form>
  )
}
