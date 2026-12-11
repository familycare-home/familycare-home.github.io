export async function validateFile(file: File): Promise<string | null> {
  if (file.size > 20 * 1024 * 1024) return 'File exceeds 20 MB.'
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

export async function readDocumentText(file: File): Promise<string> {
  const lower = file.name.toLowerCase()
  if (lower.endsWith('.txt') || lower.endsWith('.csv')) return file.text()
  if (lower.endsWith('.docx')) {
    const mammoth = await import('mammoth')
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })
    return result.value
  }
  if (lower.endsWith('.xlsx')) {
    const JSZip = (await import('jszip')).default
    const zip = await JSZip.loadAsync(await file.arrayBuffer())
    const sharedStringsFile = zip.file('xl/sharedStrings.xml')
    let sharedStrings: string[] = []
    if (sharedStringsFile) {
      const xml = new DOMParser().parseFromString(await sharedStringsFile.async('text'), 'application/xml')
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
      const xml = new DOMParser().parseFromString(await worksheet.async('text'), 'application/xml')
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
  if (lower.endsWith('.zip')) {
    const JSZip = (await import('jszip')).default
    const zip = await JSZip.loadAsync(await file.arrayBuffer())
    const entries = Object.values(zip.files).filter((entry) => !entry.dir)
    if (entries.length > 100) throw new Error('ZIP contains more than 100 files.')
    let total = 0
    const chunks: string[] = []
    for (const entry of entries) {
      const content = await entry.async('uint8array')
      total += content.length
      if (total > 20 * 1024 * 1024) throw new Error('ZIP unpacked size exceeds 20 MB.')
      const name = entry.name.toLowerCase()
      if (/\.(txt|csv)$/.test(name)) chunks.push(new TextDecoder().decode(content))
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
