import { describe, expect, test, vi } from 'vitest'
import { assertSafeEnvironment } from '../src/core/environment'

describe('safe environment', () => {
  test('refuses iframe embedding', () => {
    const top = {} as Window
    const current = {} as Window
    expect(() => assertSafeEnvironment(top, current, {} as SubtleCrypto))
      .toThrow('IFRAME_NOT_ALLOWED')
  })

  test('requires crypto.subtle', () => {
    const window = {} as Window
    expect(() => assertSafeEnvironment(window, window, undefined))
      .toThrow('WEB_CRYPTO_REQUIRED')
  })

  test('allows a top-level browser with Web Crypto', () => {
    const window = {} as Window
    expect(() => assertSafeEnvironment(window, window, vi.fn() as unknown as SubtleCrypto))
      .not.toThrow()
  })
})
