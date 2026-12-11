import { describe, expect, test } from 'vitest'
import { testConnection, SetupError } from '../src/features/setup/setup'

function response(status: number, body: unknown = {}) {
  return new Response(JSON.stringify(body), { status })
}

describe('repository setup', () => {
  test('accepts a private repository', async () => {
    await expect(testConnection('family', 'vault-data', 'token', async () =>
      response(200, { private: true }),
    )).resolves.toBeUndefined()
  })

  test('rejects public, unauthorized, missing, and server failures', async () => {
    await expect(testConnection('o', 'r', 't', async () => response(200, { private: false })))
      .rejects.toBeInstanceOf(SetupError)
    await expect(testConnection('o', 'r', 't', async () => response(401)))
      .rejects.toMatchObject({ status: 401 })
    await expect(testConnection('o', 'r', 't', async () => response(404)))
      .rejects.toMatchObject({ status: 404 })
  })
})
