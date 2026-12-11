import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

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

if (!distIndex.includes('http-equiv="Content-Security-Policy"')) {
  console.error('dist/index.html is missing the production Content-Security-Policy')
  process.exit(1)
}
if (!distIndex.includes('<meta name="referrer" content="no-referrer">')) {
  console.error('dist/index.html is missing the no-referrer policy')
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

console.log(`Checked ${files.length} dist files: no external script, style, or font URLs`)
