import { cp, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const root = dirname(require.resolve('tesseract.js'))
const candidates = [
  join(root, '..', 'dist'),
]

await mkdir('public/ocr', { recursive: true })
await mkdir('public', { recursive: true })
for (const candidate of candidates) {
  try {
    await cp(candidate, 'public/ocr', { recursive: true })
  } catch (error) {
    if (process.env.DEBUG) console.error(error)
  }
}
