import { describe, expect, test } from 'vitest'
import { initializeOwnerVault, testConnection, SetupError } from '../src/features/setup/setup'

function response(status: number, body: unknown = {}) {
  return new Response(JSON.stringify(body), { status })
}

describe('repository setup', () => {
  test('accepts the exact private vault repository', async () => {
    await expect(testConnection('token', async () =>
      response(200, { full_name: 'familycare-home/vault-data', private: true, permissions: { pull: true, push: true } }),
      true,
    )).resolves.toEqual({ private: true, read: true, write: true })
  })

  test('rejects no token, wrong token, public, and wrong repository', async () => {
    await expect(testConnection('', async () => response(200))).rejects.toMatchObject({ status: 401 })
    await expect(testConnection('wrong', async () => response(401))).rejects.toMatchObject({ status: 401 })
    await expect(testConnection('token', async () =>
      response(200, { full_name: 'familycare-home/vault-data', private: false }),
    ))
      .rejects.toBeInstanceOf(SetupError)
    await expect(testConnection('token', async () =>
      response(200, { full_name: 'other/vault-data', private: true }),
    ))
      .rejects.toMatchObject({ status: 404 })
  })

  test('owner setup requires write access', async () => {
    await expect(testConnection('token', async () =>
      response(200, { full_name: 'familycare-home/vault-data', private: true, permissions: { pull: true, push: false } }),
      true,
    )).rejects.toMatchObject({ status: 403 })
  })

  test('refuses an ambiguous response that does not prove read access', async () => {
    await expect(testConnection('token', async () =>
      response(200, { full_name: 'familycare-home/vault-data', private: true, permissions: { push: true } }),
    )).rejects.toMatchObject({ status: 403 })
  })

  test('owner setup refuses an existing data tree before creating a vault key', async () => {
    const fetcher: typeof fetch = async (input) => {
      const url = String(input)
      if (url.endsWith('/repos/familycare-home/vault-data')) {
        return response(200, {
          full_name: 'familycare-home/vault-data',
          private: true,
          permissions: { pull: true, push: true },
        })
      }
      if (url.endsWith('/git/ref/heads/main')) return response(200, { object: { sha: 'commit' } })
      if (url.endsWith('/git/commits/commit')) return response(200, { tree: { sha: 'tree' } })
      if (url.endsWith('/git/trees/tree?recursive=1')) {
        return response(200, {
          truncated: false,
          tree: [{ path: 'data/r/existing.enc', type: 'blob', sha: 'blob-sha' }],
        })
      }
      return response(404)
    }

    await expect(initializeOwnerVault('token', fetcher))
      .rejects.toMatchObject({ status: 409, message: expect.stringContaining('Recover or Join') })
  })
})
