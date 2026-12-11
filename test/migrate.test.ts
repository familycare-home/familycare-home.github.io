import { describe, expect, test } from 'vitest'
import { migrate, NewerDataError, SCHEMA_VERSION } from '../src/core/migrate'

describe('schema migration', () => {
  test('adds current schema version', () => {
    expect(migrate({ kind: 'person' }).schemaVersion).toBe(SCHEMA_VERSION)
  })

  test('rejects newer data instead of rewriting it', () => {
    expect(() => migrate({ schemaVersion: SCHEMA_VERSION + 1 })).toThrow(NewerDataError)
  })
})
