import { useEffect, useState, type FormEvent } from 'react'
import type { MemberRecord, VaultRecord } from '../../core/types'
import { get, put, remove } from '../../store/repo'
import { listBlobPaths } from '../../store/db'
import { Button } from '../../ui/Button'

export function MembersScreen() {
  const [members, setMembers] = useState<MemberRecord[]>([])
  const [name, setName] = useState('')
  const [role, setRole] = useState<MemberRecord['role']>('viewer')
  const [tokenExpiresOn, setTokenExpiresOn] = useState('')
  const [removeId, setRemoveId] = useState('')
  const [confirmName, setConfirmName] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    void (async () => {
      const paths = await listBlobPaths()
      const ids = paths.filter((path) => path.startsWith('data/r/') && path.endsWith('.enc'))
        .map((path) => path.slice('data/r/'.length, -'.enc'.length))
      const records = (await Promise.all(ids.map((id) => get<VaultRecord>(id))))
        .filter((record): record is VaultRecord => !!record && !record.deleted)
      if (active) setMembers(records.filter((record): record is MemberRecord => record.kind === 'member'))
    })().catch((error: unknown) => {
      if (active) setMessage(error instanceof Error ? error.message : 'Could not load family members.')
    })
    return () => { active = false }
  }, [])

  async function addMember(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) {
      setMessage('Enter a member name.')
      return
    }
    const member: MemberRecord = {
      id: crypto.randomUUID(),
      kind: 'member',
      updatedAt: new Date().toISOString(),
      updatedBy: 'device',
      name: name.trim(),
      role,
      addedAt: new Date().toISOString().slice(0, 10),
      tokenExpiresOn: tokenExpiresOn || undefined,
    }
    try {
      await put(member)
      setMembers((current) => [...current, member])
      setName('')
      setTokenExpiresOn('')
      setMessage('Member record saved encrypted.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save this member.')
    }
  }

  async function removeMember(member: MemberRecord) {
    if (confirmName !== member.name) return
    try {
      await remove(member.id)
      setMembers((current) => current.filter((item) => item.id !== member.id))
      setRemoveId('')
      setConfirmName('')
      setMessage('Member record removed. Revoke their GitHub token to end repository access.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not remove this member.')
    }
  }

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Family members</h1>
      {message && <p role="status">{message}</p>}
      <p className="rounded-lg border border-amber-500 p-3 text-sm">Removing a record does not revoke a GitHub token. Revoke a member token in <a className="underline" href="https://github.com/settings/tokens" target="_blank" rel="noreferrer">GitHub token settings</a> before treating access as removed.</p>
      <form onSubmit={(event) => void addMember(event)} className="space-y-3 rounded-xl border border-border bg-surface p-4">
        <h2 className="font-semibold">Add member record</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1"><span>Name</span><input aria-label="New member name" value={name} onChange={(event) => setName(event.target.value)} required className="min-h-touch w-full rounded-lg border px-3" /></label>
          <label className="space-y-1"><span>Role</span><select aria-label="New member role" value={role} onChange={(event) => setRole(event.target.value as MemberRecord['role'])} className="min-h-touch w-full rounded-lg border px-3"><option value="viewer">Viewer</option><option value="editor">Editor</option></select></label>
          <label className="space-y-1"><span>Token expiry date (owner-entered)</span><input aria-label="Member token expiry" type="date" value={tokenExpiresOn} onChange={(event) => setTokenExpiresOn(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label>
        </div>
        <Button type="submit">Save member</Button>
      </form>
      <ul className="space-y-3">
        {members.map((member) => (
          <li key={member.id} className="rounded-xl border border-border bg-surface p-4">
            <h2 className="font-semibold">{member.name}</h2>
            <p>Role: {member.role}</p>
            <p>Added: {member.addedAt}</p>
            <p>Token expiry: {member.tokenExpiresOn ?? 'Not recorded'}</p>
            {removeId === member.id
              ? <div className="mt-2 space-y-2"><label className="block space-y-1"><span>Type {member.name} to remove this record</span><input aria-label="Member removal confirmation" value={confirmName} onChange={(event) => setConfirmName(event.target.value)} className="min-h-touch w-full rounded-lg border px-3" /></label><Button type="button" disabled={confirmName !== member.name} onClick={() => void removeMember(member)}>Remove member record</Button></div>
              : <Button type="button" variant="secondary" onClick={() => setRemoveId(member.id)}>Remove member</Button>}
          </li>
        ))}
        {!members.length && <li className="text-muted">No member records yet.</li>}
      </ul>
    </section>
  )
}
