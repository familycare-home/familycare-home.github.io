import { useState } from 'react'
import { toB64Url, utf8 } from '../../core/bytes'
import { getSecrets } from '../../store/session'
import { Button } from '../../ui/Button'
import { createInvite } from './invite'

export function InviteScreen() {
  const [memberName, setMemberName] = useState('')
  const [memberToken, setMemberToken] = useState('')
  const [role, setRole] = useState<'editor' | 'viewer'>('viewer')
  const [code, setCode] = useState('')
  const [link, setLink] = useState('')
  const [message, setMessage] = useState('')

  async function generate() {
    setMessage('')
    setCode('')
    setLink('')
    try {
      const ownerSecrets = getSecrets()
      if (!ownerSecrets || ownerSecrets.role !== 'editor') {
        throw new Error('Only an editor can create member invites.')
      }
      const invite = await createInvite(ownerSecrets, memberToken, memberName, role)
      setCode(invite.code)
      setLink(`${window.location.origin}${window.location.pathname}#/join/${toB64Url(utf8(JSON.stringify(invite.box)))}`)
      setMessage('Member token verified for the fixed family vault.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not create this invite.')
    }
  }

  return (
    <section className="max-w-xl space-y-4 rounded-xl border border-border bg-surface p-5">
      <h1 className="text-2xl font-semibold">Invite member</h1>
      <label className="block space-y-1"><span>Member name</span><input aria-label="Member name" value={memberName} onChange={(event) => setMemberName(event.target.value)} required className="min-h-touch w-full rounded-lg border px-3" /></label>
      <label className="block space-y-1"><span>Member fine-grained token</span><input aria-label="Member fine-grained token" type="password" value={memberToken} onChange={(event) => setMemberToken(event.target.value)} required className="min-h-touch w-full rounded-lg border px-3" /></label>
      <label className="block space-y-1">
        <span>Role</span>
        <select aria-label="Member role" value={role} onChange={(event) => setRole(event.target.value as 'editor' | 'viewer')} className="min-h-touch w-full rounded-lg border px-3">
          <option value="viewer">Viewer</option>
          <option value="editor">Editor</option>
        </select>
      </label>
      <Button type="button" onClick={() => void generate()}>Verify token and generate invite</Button>
      {message && <p role="status">{message}</p>}
      {code && <p>Invite code: <strong>{code}</strong></p>}
      {link && <label className="block space-y-1"><span>Share this invite link</span><textarea readOnly value={link} className="min-h-32 w-full rounded-lg border p-3" /></label>}
    </section>
  )
}
