import { useState } from 'react'
import { toB64Url, utf8 } from '../../core/bytes'
import { lock } from '../../core/crypto'
import { getSecrets } from '../../store/session'
import { Button } from '../../ui/Button'
import { FAMILY_OWNER, FAMILY_REPO } from '../../core/family'
import { testConnection } from '../setup/setup'

export function InviteScreen() {
  const [role, setRole] = useState<'editor' | 'viewer'>('viewer')
  const [code, setCode] = useState('')
  const [link, setLink] = useState('')

  async function createInvite() {
    const secrets = getSecrets()
    if (!secrets) return
    await testConnection(secrets.token)
    const words = ['amber','birch','copper','delta','ember','forest']
    const inviteCode = words.slice(0, 6).join(' ')
    setCode(inviteCode)
    const box = await lock({ ...secrets, owner: FAMILY_OWNER, repo: FAMILY_REPO, role }, inviteCode)
    setLink(`${window.location.origin}${window.location.pathname}#/join/${toB64Url(utf8(JSON.stringify(box)))}`)
  }

  return (
    <section className="max-w-xl space-y-4 rounded-xl border border-border bg-surface p-5">
      <h1 className="text-2xl font-semibold">Invite member</h1>
      <label className="block space-y-1">
        <span>Role</span>
        <select value={role} onChange={(event) => setRole(event.target.value as 'editor' | 'viewer')} className="min-h-touch w-full rounded-lg border px-3">
          <option value="viewer">Viewer</option>
          <option value="editor">Editor</option>
        </select>
      </label>
      <Button type="button" onClick={createInvite}>Generate invite</Button>
      {code && <p>Invite code: <strong>{code}</strong></p>}
      {link && <textarea readOnly value={link} className="min-h-32 w-full rounded-lg border p-3" />}
    </section>
  )
}
