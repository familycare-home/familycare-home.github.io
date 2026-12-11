import { describe, expect, test } from 'vitest'
import type { Secrets } from '../src/core/crypto'
import { createInvite, verifyInvite } from '../src/features/family/invite'
import { unlock } from '../src/core/crypto'

function secrets(owner = 'familycare-home', repo = 'vault-data', token = 'good'): Secrets {
  return { vaultKey: 'k', token, owner, repo, role: 'editor', memberName: 'Asha' }
}

describe('invite repository verification', () => {
  test('rejects an invite for another repository', async () => {
    await expect(verifyInvite(secrets('other', 'vault-data'), async () =>
      new Response('{}', { status: 200 }),
    )).rejects.toMatchObject({ status: 404 })
  })

  test('rejects a wrong invite token', async () => {
    await expect(verifyInvite(secrets('familycare-home', 'vault-data', 'wrong'), async () =>
      new Response('{}', { status: 401 }),
    )).rejects.toMatchObject({ status: 401 })
  })

  test('accepts a good invite token for the exact vault', async () => {
    await expect(verifyInvite(secrets(), async () =>
      new Response(JSON.stringify({
        full_name: 'familycare-home/vault-data',
        private: true,
        permissions: { pull: true, push: false },
      }), { status: 200 }),
    )).resolves.toBeUndefined()
  })

  test('a visitor with no token cannot verify', async () => {
    await expect(verifyInvite(secrets('familycare-home', 'vault-data', ''))).rejects.toMatchObject({ status: 401 })
  })

  test('creates a random-word invite carrying the member token and chosen role', async () => {
    const fetchMemberRepo = async () => new Response(JSON.stringify({
      full_name: 'familycare-home/vault-data',
      private: true,
      permissions: { pull: true, push: false },
    }), { status: 200 })
    const { code, box } = await createInvite(
      secrets(),
      'member-token',
      'Ravi',
      'viewer',
      fetchMemberRepo,
      [0, 1, 2, 3, 4, 5],
    )
    expect(code.split(' ')).toHaveLength(6)
    expect(new Set(code.split(' ')).size).toBe(6)
    await expect(unlock(box, code)).resolves.toMatchObject({
      token: 'member-token',
      memberName: 'Ravi',
      role: 'viewer',
      owner: 'familycare-home',
      repo: 'vault-data',
    })
  })

  test('requires write access for editor invites', async () => {
    await expect(createInvite(
      secrets(),
      'read-only-token',
      'Ravi',
      'editor',
      async () => new Response(JSON.stringify({
        full_name: 'familycare-home/vault-data',
        private: true,
        permissions: { pull: true, push: false },
      }), { status: 200 }),
    )).rejects.toMatchObject({ status: 403 })
  })
})
