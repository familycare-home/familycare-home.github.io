import { describe, expect, test } from 'vitest'
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'

describe('release privacy guards', () => {
  test('production HTML contains no external script, style, or font hosts', async () => {
    if (!existsSync('dist/index.html')) return
    const html = await readFile('dist/index.html', 'utf8')
    expect(html).not.toMatch(/<(?:script|link)[^>]+(?:src|href)=["']https?:\/\//i)
  })

  test('source has no third-party runtime script URLs', async () => {
    const files = ['src/App.tsx', 'index.html']
    for (const file of files) {
      const source = await readFile(file, 'utf8')
      expect(source).not.toMatch(/<script[^>]+https?:\/\//i)
    }
  })
})
