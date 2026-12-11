import { describe, expect, test } from 'vitest'
import JSZip from 'jszip'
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

  test('reads TXT and CSV entries from ZIP archives', async () => {
    const zip = new JSZip()
    zip.file('notes.txt', 'Patient: Ramesh Sharma')
    zip.file('table.csv', 'lab,value\nHbA1c,6.1')
    const archive = new File([await zip.generateAsync({ type: 'uint8array' })], 'archive.zip')
    await expect(readDocumentText(archive)).resolves.toContain('Patient: Ramesh Sharma')
    await expect(readDocumentText(archive)).resolves.toContain('HbA1c,6.1')
  })

  test('rejects ZIP archives above the file-count and unpacked-size limits', async () => {
    const countZip = new JSZip()
    for (let index = 0; index <= 100; index++) countZip.file(`file-${index}.txt`, '')
    const tooManyFiles = new File([
      await countZip.generateAsync({ type: 'uint8array' }),
    ], 'many.zip')
    await expect(readDocumentText(tooManyFiles)).rejects.toThrow('more than 100 files')

    const sizeZip = new JSZip()
    sizeZip.file('large.txt', 'x'.repeat(20 * 1024 * 1024 + 1), { compression: 'DEFLATE' })
    const tooLarge = new File([
      await sizeZip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }),
    ], 'large.zip')
    await expect(readDocumentText(tooLarge)).rejects.toThrow('unpacked size exceeds 20 MB')
  })

  test('rejects unsupported text and oversize files', async () => {
    await expect(validateFile(new File(['test'], 'report.exe'))).resolves.toContain('Unsupported')
    await expect(validateFile(new File([new Uint8Array(20 * 1024 * 1024 + 1)], 'large.pdf'))).resolves.toContain('20 MB')
  })
})
