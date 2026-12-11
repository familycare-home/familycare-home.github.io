import { describe, expect, test } from 'vitest'
import { readDocumentText, validateFile } from '../src/ingest/files'

describe('additional file types', () => {
  test('accepts DOCX, XLSX, CSV, TXT and ZIP', async () => {
    for (const name of ['report.docx', 'labs.xlsx', 'family.csv', 'notes.txt', 'archive.zip']) {
      await expect(validateFile(new File(['test'], name))).resolves.toBeNull()
    }
  })

  test('reads TXT and CSV on the device', async () => {
    await expect(readDocumentText(new File(['Patient: Ramesh'], 'notes.txt'))).resolves.toContain('Ramesh')
    await expect(readDocumentText(new File(['name,value\nRamesh,6.1'], 'labs.csv'))).resolves.toContain('Ramesh')
  })

  test('rejects unsupported text and oversize files', async () => {
    await expect(validateFile(new File(['test'], 'report.exe'))).resolves.toContain('Unsupported')
    await expect(validateFile(new File([new Uint8Array(20 * 1024 * 1024 + 1)], 'large.pdf'))).resolves.toContain('20 MB')
  })
})
