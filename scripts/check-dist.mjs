import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = await Promise.all(entries.map(async (entry) => {
    const path = join(directory, entry.name)
    return entry.isDirectory() ? listFiles(path) : [path]
  }))
  return files.flat()
}

const files = await listFiles('dist')
const offenders = []
const distIndex = await readFile('dist/index.html', 'utf8')
const entryAsset = distIndex.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/)?.[1]?.replace(/^\//, '')

if (!distIndex.includes('http-equiv="Content-Security-Policy"')) {
  console.error('dist/index.html is missing the production Content-Security-Policy')
  process.exit(1)
}
if (!distIndex.includes('<meta name="referrer" content="no-referrer">')) {
  console.error('dist/index.html is missing the no-referrer policy')
  process.exit(1)
}
if (!entryAsset) {
  console.error('dist/index.html is missing its module entry script')
  process.exit(1)
}
if (/script-src[^"]*unsafe-inline|script-src[^"]*[^-]unsafe-eval/i.test(distIndex)) {
  console.error('dist/index.html uses a forbidden script CSP fallback')
  process.exit(1)
}

for (const file of files) {
  if (!/\.(html|css)$/i.test(file)) continue
  const contents = await readFile(file, 'utf8')
  const externalAssetPattern = file.endsWith('.html')
    ? /<(?:script|link)[^>]+(?:src|href)=["']https?:\/\//i
    : /(?:@import\s+["']https?:\/\/|url\(["']?https?:\/\/)/i
  if (externalAssetPattern.test(contents) || (file.endsWith('.html') && /<style[^>]*>[\s\S]*?https?:\/\//i.test(contents))) {
    offenders.push(file)
  }
}

if (offenders.length > 0) {
  console.error(`External URL found in production output:\n${offenders.join('\n')}`)
  process.exit(1)
}

const manifest = JSON.parse(await readFile('dist/.vite/manifest.json', 'utf8'))
const entry = Object.values(manifest).find((chunk) => chunk.file === entryAsset)
if (!entry) {
  console.error(`Build manifest has no entry for ${entryAsset}`)
  process.exit(1)
}

const initialJavascript = new Set()
const visitedChunks = new Set()
function collectInitialChunks(chunk) {
  if (visitedChunks.has(chunk.file)) return
  visitedChunks.add(chunk.file)
  if (chunk.file.endsWith('.js')) initialJavascript.add(join('dist', chunk.file))
  for (const importedKey of chunk.imports ?? []) {
    const importedChunk = manifest[importedKey]
    if (!importedChunk) {
      throw new Error(`Build manifest is missing imported chunk ${importedKey}`)
    }
    collectInitialChunks(importedChunk)
  }
}
collectInitialChunks(entry)

const initialGzipBytes = await Promise.all([...initialJavascript].map(async (file) =>
  gzipSync(await readFile(file)).byteLength,
)).then((sizes) => sizes.reduce((total, size) => total + size, 0))
const initialGzipKilobytes = initialGzipBytes / 1000
if (initialGzipBytes >= 250_000) {
  console.error(`Initial JavaScript is ${initialGzipKilobytes.toFixed(2)} KB gzipped; budget is under 250 KB.`)
  process.exit(1)
}

console.log(`Checked ${files.length} dist files: no external script, style, or font URLs`)
console.log(`Initial JavaScript: ${initialGzipKilobytes.toFixed(2)} KB gzipped (budget: under 250 KB)`)
