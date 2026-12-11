const MAX_FILE_SIZE = 20 * 1024 * 1024
const MAX_ZIP_FILES = 100
const MAX_ZIP_UNPACKED_SIZE = 20 * 1024 * 1024

export async function validateFile(file: File): Promise<string | null> {
  if (file.size > MAX_FILE_SIZE) return 'File exceeds 20 MB.'
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return null
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return null
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return null
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return null
  const lower = file.name.toLowerCase()
  if (/\.(docx|xlsx|csv|txt|zip)$/.test(lower)) return null
  if (file.type === 'image/heic' || file.name.toLowerCase().endsWith('.heic')) {
    return 'HEIC is not supported. Switch the camera to JPEG.'
  }
  return 'Unsupported file. Use PDF, JPEG, PNG, WebP, DOCX, XLSX, CSV, TXT, or ZIP.'
}

function parseXlsxXml(source: string): XMLDocument {
  const xml = new DOMParser().parseFromString(source, 'application/xml')
  if (xml.getElementsByTagName('parsererror').length) {
    throw new Error('The XLSX file contains invalid XML.')
  }
  return xml
}

async function readXlsxText(data: ArrayBuffer): Promise<string> {
  const JSZip = (await import('jszip')).default
  const zip = await JSZip.loadAsync(data)
  const sharedStringsFile = zip.file('xl/sharedStrings.xml')
  let sharedStrings: string[] = []
  if (sharedStringsFile) {
    const xml = parseXlsxXml(await sharedStringsFile.async('text'))
    sharedStrings = [...xml.getElementsByTagName('si')].map((item) =>
      [...item.getElementsByTagName('t')].map((text) => text.textContent ?? '').join(''),
    )
  }
  const worksheets = Object.keys(zip.files)
    .filter((name) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(name))
    .sort()
  const rows: string[] = []
  for (const worksheetName of worksheets) {
    const worksheet = zip.file(worksheetName)
    if (!worksheet) continue
    const xml = parseXlsxXml(await worksheet.async('text'))
    for (const row of xml.getElementsByTagName('row')) {
      const values: string[] = []
      for (const cell of row.getElementsByTagName('c')) {
        const type = cell.getAttribute('t')
        const value = cell.getElementsByTagName('v')[0]?.textContent ?? ''
        values.push(type === 's' ? (sharedStrings[Number(value)] ?? '') : value)
      }
      rows.push(values.join(','))
    }
  }
  return rows.join('\n')
}

async function readDocxText(data: ArrayBuffer): Promise<string> {
  const mammoth = await import('mammoth')
  const result = await mammoth.extractRawText({ arrayBuffer: data })
  return result.value
}

async function readSupportedText(name: string, data: ArrayBuffer): Promise<string> {
  const lower = name.toLowerCase()
  if (lower.endsWith('.txt') || lower.endsWith('.csv')) return new TextDecoder().decode(data)
  if (lower.endsWith('.docx')) return readDocxText(data)
  if (lower.endsWith('.xlsx')) return readXlsxText(data)
  return ''
}

function declaredUncompressedSize(entry: { name: string }): number {
  const internalData: unknown = Reflect.get(entry, '_data')
  if (!internalData || typeof internalData !== 'object') {
    throw new Error(`ZIP entry has no size metadata: ${entry.name}`)
  }
  const size: unknown = Reflect.get(internalData, 'uncompressedSize')
  if (typeof size !== 'number' || !Number.isSafeInteger(size) || size < 0) {
    throw new Error(`ZIP entry has invalid size metadata: ${entry.name}`)
  }
  return size
}

export async function readDocumentText(file: File): Promise<string> {
  const lower = file.name.toLowerCase()
  if (/\.(txt|csv|docx|xlsx)$/.test(lower)) {
    return readSupportedText(lower, await file.arrayBuffer())
  }
  if (lower.endsWith('.zip')) {
    const JSZip = (await import('jszip')).default
    const zip = await JSZip.loadAsync(await file.arrayBuffer())
    const entries = Object.values(zip.files).filter((entry) => !entry.dir)
    if (entries.length > MAX_ZIP_FILES) {
      throw new Error(`ZIP contains more than ${MAX_ZIP_FILES} files.`)
    }
    let total = 0
    for (const entry of entries) {
      total += declaredUncompressedSize(entry)
      if (total > MAX_ZIP_UNPACKED_SIZE) {
        throw new Error('ZIP unpacked size exceeds 20 MB.')
      }
    }
    const chunks: string[] = []
    for (const entry of entries) {
      if (!/\.(txt|csv|docx|xlsx)$/i.test(entry.name)) continue
      const content = await entry.async('uint8array')
      const data = Uint8Array.from(content).buffer
      const text = await readSupportedText(entry.name, data)
      if (text) chunks.push(text)
    }
    return chunks.join('\n')
  }
  return ''
}

export async function sha256File(file: File): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/heic') return file
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 2500 / Math.max(bitmap.width, bitmap.height))
  if (scale === 1) {
    bitmap.close()
    return file
  }
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')
  if (!context) return file
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.85),
  )
  return blob ? new File([blob], file.name, { type: 'image/jpeg' }) : file
}
