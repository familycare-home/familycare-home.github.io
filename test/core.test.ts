import { describe, expect, test } from 'vitest'
import * as C from '../src/core/crypto'
import { fromUtf8, toB64, utf8, fromB64, toB64Url, fromB64Url } from '../src/core/bytes'
import { guessDate, guessPerson, guessType, findDates, type Person } from '../src/ingest/classify'
import { parseExtraction, redact } from '../src/ingest/ai'

const secrets: C.Secrets = { vaultKey: 'k', token: 't', owner: 'o', repo: 'r', role: 'editor', memberName: 'Asha' }
const people: Person[] = [
  { id: 'p1', fullName: 'Ramesh Kumar Sharma', aliases: ['R K Sharma'], dob: '1962-03-04' },
  { id: 'p2', fullName: 'Sunita Sharma', aliases: [], dob: '1965-07-09' },
]

describe('core reference code', () => {
  test('base64 round trips', () => {
    for (const n of [0, 1, 2, 3, 70000]) {
      const b = new Uint8Array(n).map((_, i) => i % 251)
      expect(fromB64(toB64(b))).toEqual(b)
      expect(fromB64Url(toB64Url(b))).toEqual(b)
    }
  })

  test('seal/open round trip; fresh IV every time', async () => {
    const key = await C.importVaultKey(C.newVaultKeyBytes())
    const a = await C.seal(key, 'data/a.enc', utf8('HbA1c 6.1'))
    const b = await C.seal(key, 'data/a.enc', utf8('HbA1c 6.1'))
    expect(a).not.toEqual(b)
    expect(fromUtf8(await C.open(key, 'data/a.enc', a))).toBe('HbA1c 6.1')
    expect(fromUtf8(a)).not.toContain('HbA1c')
  })

  test('open rejects tampering, moved file, wrong key and junk', async () => {
    const key = await C.importVaultKey(C.newVaultKeyBytes())
    const other = await C.importVaultKey(C.newVaultKeyBytes())
    const f = await C.seal(key, 'data/a.enc', utf8('secret'))
    const bad = f.slice()
    bad[bad.length - 1]! ^= 1
    await expect(C.open(key, 'data/a.enc', bad)).rejects.toThrow()
    await expect(C.open(key, 'data/b.enc', f)).rejects.toThrow()
    await expect(C.open(other, 'data/a.enc', f)).rejects.toThrow()
    await expect(C.open(key, 'data/a.enc', utf8('hello'))).rejects.toThrow(/NOT_A_VAULT_FILE/)
  })

  test('device box: right passphrase opens, wrong one fails', async () => {
    const box = await C.lock(secrets, 'mango river lantern copper seven')
    expect(box.it).toBe(600_000)
    expect(await C.unlock(box, 'mango river lantern copper seven')).toEqual(secrets)
    await expect(C.unlock(box, 'wrong')).rejects.toThrow(/WRONG_PASSPHRASE/)
    expect(JSON.stringify(box)).not.toContain('"token"')
  })

  test('recovery key round trips and catches typos', async () => {
    for (let i = 0; i < 20; i++) {
      const vk = C.newVaultKeyBytes()
      const text = await C.toRecoveryKey(vk)
      expect(await C.fromRecoveryKey(text.toLowerCase())).toEqual(vk)
      const typo = (text[0] === 'A' ? 'B' : 'A') + text.slice(1)
      await expect(C.fromRecoveryKey(typo)).rejects.toThrow(/BAD_RECOVERY_KEY/)
    }
  })

  test('dates are day-first and impossible dates are dropped', () => {
    expect(findDates('on 05/03/2026, 7 Aug 2025, 2024-01-31, 31/02/2026').map((d) => d.date))
      .toEqual(['2026-03-05', '2025-08-07', '2024-01-31'])
  })

  test('report date beats DOB and next-review date', () => {
    expect(guessDate('DOB: 04/03/1962  Collected on: 12-11-2026  Next review: 12-12-2026', '2026-12-11'))
      .toEqual({ value: '2026-11-12', confidence: 0.9 })
  })

  test('person match: surname alone never matches', () => {
    expect(guessPerson('Mr. Sharma', people).value).toBeNull()
    expect(guessPerson('Patient: R. K. Sharma', people).value).toBe('p1')
    expect(guessPerson('Mrs SUNITA SHARMA, DOB 09/07/1965', people).value).toBe('p2')
    expect(guessPerson('Ramesh Kumar Sharma and Sunita Sharma', people).value).toBeNull()
  })

  test('document type rules', () => {
    expect(guessType('Haemoglobin 13.1 Reference Range 12-16').value).toBe('lab_report')
    expect(guessType('Rx Tab. Metformin 1-0-1 after food').value).toBe('prescription')
    expect(guessType('Policy Schedule. Sum Insured 500000. Premium').value).toBe('insurance_policy')
    expect(guessType('hello').value).toBe('other')
  })

  test('redact removes identifiers but keeps medical values and dates', () => {
    const out = redact(
      'Patient Name: Ramesh Sharma\nAadhaar 1234 5678 9012 PAN ABCDE1234F\nPhone +91 98765 43210 a@b.com\n' +
      'DOB: 04/03/1962\nUHID MH/2023/0045678\nSunita attended. HbA1c 6.1 % Platelets 250000 Date 2026-11-12', people)
    for (const leak of ['Ramesh', 'Sharma', 'Sunita', '1234 5678', 'ABCDE1234F', '98765', 'a@b.com', '0045678', '04/03/1962']) {
      expect(out).not.toContain(leak)
    }
    for (const keep of ['HbA1c 6.1 %', '250000', '2026-11-12']) expect(out).toContain(keep)
  })

  test('model output is validated, not trusted', () => {
    expect(parseExtraction('not json')).toBeNull()
    expect(parseExtraction('{"docType":"delete_everything"}')).toBeNull()
    const e = parseExtraction('```json\n{"docType":"lab_report","date":"12/11/2026","labs":[{"test":"TSH","value":2},null],"evil":1}\n```')!
    expect(e.date).toBeNull()
    expect(e.labs).toEqual([{ test: 'TSH', value: '', unit: '', range: '' }])
    expect('evil' in e).toBe(false)
  })
})
