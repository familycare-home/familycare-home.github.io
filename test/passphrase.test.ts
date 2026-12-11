import { describe, expect, test } from 'vitest'
import { suggestPassphrase, validatePassphrase, WORD_LIST } from '../src/core/passphrase'

describe('passphrase rules', () => {
  test('bundles at least 2000 words', () => {
    expect(WORD_LIST.length).toBeGreaterThanOrEqual(2000)
  })

  test('accepts four words or sixteen characters', () => {
    expect(validatePassphrase('mango river lantern copper')).toBeNull()
    expect(validatePassphrase('sixteenchars1234')).toBeNull()
    expect(validatePassphrase('short two')).toContain('4 words')
  })

  test('suggests five words', () => {
    const suggestion = suggestPassphrase((values) => {
      values.fill(1)
      return values
    })
    expect(suggestion.trim().split(/\s+/)).toHaveLength(5)
  })
})
