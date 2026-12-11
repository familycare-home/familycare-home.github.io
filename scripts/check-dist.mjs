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
