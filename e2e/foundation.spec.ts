import { expect, test, type Page, type Route } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import JSZip from 'jszip'

type GitHubRoute = (route: Route) => Promise<void>
const githubRoutes = new WeakMap<Page, GitHubRoute>()

async function expectNoSeriousAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations.filter((violation) =>
    ['serious', 'critical'].includes(violation.impact ?? ''),
  )).toEqual([])
}

function createGitHubMock(): GitHubRoute {
  let sequence = 0
  let head = 'empty-commit'
  const blobs = new Map<string, string>()
  const trees = new Map<string, Map<string, string>>([['empty-tree', new Map()]])
  const commits = new Map<string, { tree: string; parent?: string }>([['empty-commit', { tree: 'empty-tree' }]])
  return async (route) => {
    const url = new URL(route.request().url())
    const path = url.pathname.replace('/repos/familycare-home/vault-data', '')
    const method = route.request().method()
    const body = method === 'POST' || method === 'PATCH'
      ? route.request().postDataJSON() as {
          content?: string
          base_tree?: string
          tree?: { path: string; sha: string | null }[] | string
          parents?: string[]
          sha?: string
        }
      : {}
    if (path === '/git/ref/heads/main') {
      await route.fulfill({ status: 200, json: { object: { sha: head } } })
    } else if (path.startsWith('/git/commits/')) {
      const commit = commits.get(path.slice('/git/commits/'.length))
      await route.fulfill(commit
        ? { status: 200, json: { tree: { sha: commit.tree } } }
        : { status: 404, json: {} })
    } else if (path === '/git/blobs' && method === 'POST') {
      const sha = `blob-${++sequence}`
      blobs.set(sha, body.content ?? '')
      await route.fulfill({ status: 201, json: { sha } })
    } else if (path.startsWith('/git/blobs/')) {
      const content = blobs.get(path.slice('/git/blobs/'.length))
      await route.fulfill(content
        ? { status: 200, json: { content } }
        : { status: 404, json: {} })
    } else if (path === '/git/trees' && method === 'POST') {
      const files = new Map(trees.get(body.base_tree ?? '') ?? [])
      for (const entry of Array.isArray(body.tree) ? body.tree : []) {
        if (entry.sha === null) files.delete(entry.path)
        else files.set(entry.path, entry.sha)
      }
      const sha = `tree-${++sequence}`
      trees.set(sha, files)
      await route.fulfill({ status: 201, json: { sha } })
    } else if (path.startsWith('/git/trees/')) {
      const tree = trees.get(path.slice('/git/trees/'.length))
      await route.fulfill(tree
        ? { status: 200, json: { truncated: false, tree: [...tree].map(([entryPath, sha]) => ({ path: entryPath, sha, type: 'blob' })) } }
        : { status: 404, json: {} })
    } else if (path === '/git/commits' && method === 'POST') {
      const sha = `commit-${++sequence}`
      commits.set(sha, { tree: String(body.tree), parent: body.parents?.[0] })
      await route.fulfill({ status: 201, json: { sha } })
    } else if (path === '/git/refs/heads/main' && method === 'PATCH') {
      const next = commits.get(body.sha ?? '')
      if (!body.sha || !next || next.parent !== head) {
        await route.fulfill({ status: 422, json: { message: 'not a fast forward' } })
      } else {
        head = body.sha
        await route.fulfill({ status: 200, json: {} })
      }
    } else {
      await route.fulfill({
        status: 200,
        json: { full_name: 'familycare-home/vault-data', private: true, permissions: { pull: true, push: true } },
      })
    }
  }
}

test.beforeEach(async ({ page }) => {
  const handler = createGitHubMock()
  githubRoutes.set(page, handler)
  await page.route('https://api.github.com/**', handler)
})

test('responsive shell loads without console errors', async ({ page }) => {
  const consoleErrors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })

  await page.goto('/#/home')
  await page.getByRole('button', { name: 'Owner setup' }).click()
  await page.route('https://api.github.com/repos/familycare-home/vault-data', async (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        full_name: 'familycare-home/vault-data',
        private: true,
        permissions: { pull: true, push: true },
      }),
    }),
  )
  await page.getByLabel('Fine-grained token').fill('sample-token')
  await page.getByLabel('Confirm passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Test and save' }).click()
  await expect(page.getByRole('heading', { name: 'FamilyCare', level: 1 })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).first()).toBeVisible()

  await page.screenshot({
    path: `test-results/familycare-${test.info().project.name}.png`,
  })

  expect(consoleErrors).toEqual([])
})

test('PWA caches the app shell for offline use and never caches GitHub API responses', async ({ page, context }) => {
  await page.goto('/#/home')
  await expect(page.getByRole('button', { name: 'Owner setup' })).toBeVisible()
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.reload()
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
  await expectNoSeriousAxeViolations(page)

  const cachedUrls = await page.evaluate(async () => {
    const cacheNames = await caches.keys()
    const requests = await Promise.all(cacheNames.map(async (name) => (await caches.open(name)).keys()))
    return requests.flat().map((request) => request.url)
  })
  expect(cachedUrls.some((url) => url.includes('api.github.com'))).toBe(false)

  await context.setOffline(true)
  try {
    await page.reload()
    await expect(page.getByRole('button', { name: 'Owner setup' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Join with invite' })).toBeVisible()
  } finally {
    await context.setOffline(false)
  }
})

test('install guide gives iPhone and Android steps and remembers dismissal', async ({ page }) => {
  await page.goto('/#/home')
  await page.getByRole('button', { name: 'Owner setup' }).click()
  await page.getByLabel('Fine-grained token').fill('owner-token')
  await page.getByLabel('Confirm passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Test and save' }).click()
  await expect(page.getByRole('heading', { name: 'Install FamilyCare' })).toBeVisible()
  await expectNoSeriousAxeViolations(page)
  await page.getByRole('heading', { name: 'Install FamilyCare' }).click()
  await expect(page.getByText(/Open FamilyCare in Safari/)).toBeVisible()
  await expect(page.getByText(/Open FamilyCare in Chrome/)).toBeVisible()
  await page.getByRole('button', { name: 'Dismiss install guide' }).click()
  await expect(page.getByRole('heading', { name: 'Install FamilyCare' })).toHaveCount(0)

  await page.reload()
  await page.getByLabel('Passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByRole('heading', { name: 'Install FamilyCare' })).toHaveCount(0)
})

test('first run creates and unlocks a passphrase box', async ({ page }) => {
  await page.goto('/#/home')
  await page.getByRole('button', { name: 'Owner setup' }).click()
  await page.route('https://api.github.com/repos/familycare-home/vault-data', async (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        full_name: 'familycare-home/vault-data',
        private: true,
        permissions: { pull: true, push: true },
      }),
    }),
  )
  await page.getByLabel('Fine-grained token').fill('sample-token')
  await page.getByLabel('Confirm passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Test and save' }).click()
  await expect(page.getByRole('heading', { name: 'FamilyCare', level: 1 })).toBeVisible()

  await page.getByRole('button', { name: 'Lock' }).click()
  await page.getByLabel('Passphrase').fill('wrong passphrase')
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByRole('alert')).toContainText('Wrong passphrase')

  await page.getByLabel('Passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByRole('heading', { name: 'FamilyCare', level: 1 })).toBeVisible()
})

test('creates and validates a family person', async ({ page }) => {
  await page.goto('/#/home')
  await page.getByRole('button', { name: 'Owner setup' }).click()
  await page.route('https://api.github.com/repos/familycare-home/vault-data', async (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        full_name: 'familycare-home/vault-data',
        private: true,
        permissions: { pull: true, push: true },
      }),
    }),
  )
  await page.getByLabel('Fine-grained token').fill('sample-token')
  await page.getByLabel('Confirm passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Test and save' }).click()
  await page.goto('/#/person/new')
  await page.getByLabel('Full name').fill('Ramesh Kumar Sharma')
  await page.getByLabel('Relation').fill('Father')
  await page.getByRole('button', { name: 'Save person' }).click()
  await expect(page.getByRole('heading', { name: 'FamilyCare', level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Ramesh Kumar Sharma' })).toBeVisible()
})

test('passes serious and critical accessibility scans across app screens', async ({ page }) => {
  await page.goto('/#/home')
  await expect(page.getByRole('button', { name: 'Owner setup' })).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Join with invite' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Recover' })).toBeFocused()
  await expectNoSeriousAxeViolations(page)
  await page.goto('/#/recover')
  await expect(page.getByRole('heading', { name: 'Recover vault' })).toBeVisible()
  await expectNoSeriousAxeViolations(page)
  await page.goto('/#/join')
  await expect(page.getByRole('heading', { name: 'Join FamilyCare' })).toBeVisible()
  await expectNoSeriousAxeViolations(page)
  await page.goto('/#/home')
  await page.getByRole('button', { name: 'Owner setup' }).click()
  await expectNoSeriousAxeViolations(page)
  await page.route('https://api.github.com/repos/familycare-home/vault-data', async (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        full_name: 'familycare-home/vault-data',
        private: true,
        permissions: { pull: true, push: true },
      }),
    }),
  )
  await page.getByLabel('Fine-grained token').fill('sample-token')
  await page.getByLabel('Confirm passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Test and save' }).click()
  await expectNoSeriousAxeViolations(page)

  for (const route of ['/home', '/person/new', '/add', '/records', '/more', '/review', '/batch', '/new-person', '/insurance', '/insurance/not-found', '/health', '/invite', '/members', '/backup', '/guide', '/ai', '/conflict', '/document/not-found']) {
    if (route !== '/home') await page.goto(`/#${route}`)
    await expect(page.locator('main')).toBeVisible()
    await expectNoSeriousAxeViolations(page)
  }

  await page.getByRole('button', { name: 'Use larger text' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'large')
  await page.reload()
  await page.getByLabel('Passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByRole('button', { name: 'Use regular text' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'large')
})

test('in-app guide covers document review, invites, lost phones, and recovery', async ({ page }) => {
  await page.goto('/#/home')
  await page.getByRole('button', { name: 'Owner setup' }).click()
  await page.getByLabel('Fine-grained token').fill('sample-token')
  await page.getByLabel('Confirm passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Test and save' }).click()
  await page.getByRole('link', { name: 'More', exact: true }).first().click()
  await page.getByRole('link', { name: 'FamilyCare guide' }).click()

  await expect(page.getByRole('heading', { name: 'FamilyCare guide' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Add and review documents' })).toBeVisible()
  await expect(page.getByText(/Press Confirm to file/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Invite a family member' })).toBeVisible()
  await expect(page.getByText(/six-word code through separate channels/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'If a phone is lost' })).toBeVisible()
  await expect(page.getByText(/does not end repository access/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Recover on a new device' })).toBeVisible()
  await expectNoSeriousAxeViolations(page)
})

test('visitor cannot reach app with no token and wrong token is rejected', async ({ page }) => {
  await page.goto('/#/home')
  await expect(page.getByRole('button', { name: 'Join with invite' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Recover' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Owner setup' })).toBeVisible()
  await expect(page.getByLabel('Passphrase')).toHaveCount(0)

  await page.getByRole('button', { name: 'Owner setup' }).click()
  await page.route('https://api.github.com/repos/familycare-home/vault-data', async (route) =>
    route.fulfill({ status: 401, contentType: 'application/json', body: '{}' }),
  )
  await page.getByLabel('Fine-grained token').fill('wrong-token')
  await page.getByLabel('Confirm passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Test and save' }).click()
  await expect(page.getByRole('alert')).toContainText('Token expired or invalid')
})

test('fixture health data stays encrypted in storage and out of requests, URLs, and console', async ({ page }) => {
  const fixtureName = 'Asha Sharma'
  const fixtureAllergy = 'Synthetic allergy'
  const token = 'privacy-test-token'
  const passphrase = 'mango river lantern copper seven'
  const requestUrls: string[] = []
  const requestBodies: string[] = []
  const consoleErrors: string[] = []
  page.on('request', (request) => {
    requestUrls.push(request.url())
    if (request.postData()) requestBodies.push(request.postData()!)
  })
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })

  await page.goto('/#/home')
  await page.getByRole('button', { name: 'Owner setup' }).click()
  await page.getByLabel('Fine-grained token').fill(token)
  await page.getByLabel('Confirm passphrase').fill(passphrase)
  await page.getByRole('button', { name: 'Test and save' }).click()
  await page.goto('/#/person/new')
  await page.getByLabel('Full name').fill(fixtureName)
  await page.getByLabel('Relation').fill('Parent')
  await page.getByLabel('Allergies').fill(fixtureAllergy)
  await page.getByRole('button', { name: 'Save person' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Synced. 1 change(s) sent' })).toBeVisible()

  const persistedValues = await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('familycare')
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    const collect = (value: unknown): string[] => {
      if (typeof value === 'string') return [value]
      if (value instanceof Uint8Array) return [new TextDecoder().decode(value)]
      if (value instanceof ArrayBuffer) return [new TextDecoder().decode(value)]
      if (Array.isArray(value)) return value.flatMap(collect)
      if (value && typeof value === 'object') return Object.values(value).flatMap(collect)
      return []
    }
    const storeNames = [...database.objectStoreNames]
    const transaction = database.transaction(storeNames, 'readonly')
    const values = await Promise.all(storeNames.map((name) => new Promise<unknown[]>((resolve, reject) => {
      const request = transaction.objectStore(name).getAll()
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })))
    database.close()
    return [
      ...Object.values(localStorage),
      ...Object.values(sessionStorage),
      ...values.flatMap((entries) => entries.flatMap(collect)),
    ]
  })
  const sensitiveValues = [fixtureName, fixtureAllergy, token, passphrase]
  for (const value of sensitiveValues) {
    expect(requestUrls.some((url) => url.includes(value))).toBe(false)
    expect(consoleErrors.some((line) => line.includes(value))).toBe(false)
    expect(persistedValues.some((entry) => entry.includes(value))).toBe(false)
  }
  expect(requestBodies.some((body) => body.includes(fixtureName) || body.includes(fixtureAllergy))).toBe(false)
  expect(requestUrls.every((url) => {
    const origin = new URL(url).origin
    return origin === new URL(page.url()).origin || origin === 'https://api.github.com'
  })).toBe(true)
  expect(await page.context().cookies()).toEqual([])
  expect(consoleErrors).toEqual([])
})

test('pulling down from the top syncs the vault on touch screens', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Pull-to-sync is a touch-screen interaction.')
  await page.goto('/#/home')
  await page.getByRole('button', { name: 'Owner setup' }).click()
  await page.getByLabel('Fine-grained token').fill('sample-token')
  await page.getByLabel('Confirm passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Test and save' }).click()
  await expect(page.getByRole('button', { name: 'Sync now' })).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'Synced.' })).toBeVisible()

  let refRequests = 0
  page.on('request', (request) => {
    if (request.url().includes('/git/ref/heads/main')) refRequests += 1
  })
  await page.evaluate(() => {
    const main = document.querySelector('main')
    if (!main) throw new Error('Main app region is missing.')
    const start = new Touch({ identifier: 1, target: main, clientX: 50, clientY: 100 })
    const end = new Touch({ identifier: 1, target: main, clientX: 52, clientY: 205 })
    main.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [start] }))
    main.dispatchEvent(new TouchEvent('touchend', { bubbles: true, changedTouches: [end], touches: [] }))
  })
  await expect.poll(() => refRequests).toBeGreaterThan(0)
})

test('upload results flow into a confirmed batch group', async ({ page }) => {
  await page.goto('/#/home')
  await page.getByRole('button', { name: 'Owner setup' }).click()
  await page.route('https://api.github.com/repos/familycare-home/vault-data', async (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        full_name: 'familycare-home/vault-data',
        private: true,
        permissions: { pull: true, push: true },
      }),
    }),
  )
  await page.getByLabel('Fine-grained token').fill('sample-token')
  await page.getByLabel('Confirm passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Test and save' }).click()

  await page.goto('/#/person/new')
  await page.getByLabel('Full name').fill('Asha Sharma')
  await page.getByLabel('Relation').fill('Parent')
  await page.getByRole('button', { name: 'Save person' }).click()
  await page.getByRole('link', { name: 'Add', exact: true }).first().click()
  await expect(page.getByRole('heading', { name: 'Add documents' })).toBeVisible()
  await page.getByLabel('Choose files').setInputFiles({
    name: 'lab-report.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Patient: Asha Sharma\nReport Date: 2026-01-12'),
  })
  await page.getByRole('button', { name: 'Save and review files' }).click()
  await page.getByRole('button', { name: 'Continue to batch review' }).click()
  await expectNoSeriousAxeViolations(page)
  await expect(page.getByRole('heading', { name: 'Asha Sharma' })).toBeVisible()
  await page.getByRole('button', { name: 'Confirm all' }).click()
  await expect(page.getByText('1 file(s) confirmed for Asha Sharma.', { exact: true })).toBeVisible()
})

test('new-person queue groups files and supports create, alias, and skip', async ({ page }) => {
  await page.goto('/#/home')
  await page.getByRole('button', { name: 'Owner setup' }).click()
  await page.route('https://api.github.com/repos/familycare-home/vault-data', async (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        full_name: 'familycare-home/vault-data',
        private: true,
        permissions: { pull: true, push: true },
      }),
    }),
  )
  await page.getByLabel('Fine-grained token').fill('sample-token')
  await page.getByLabel('Confirm passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Test and save' }).click()
  await page.getByRole('link', { name: 'Add', exact: true }).first().click()

  await page.getByLabel('Choose files').setInputFiles([
    {
      name: 'nisha-lab.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Patient: Nisha Patel\nDOB: 2001-02-03 Sex: Female'),
    },
    {
      name: 'nisha-bill.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Patient: Nisha Patel'),
    },
    {
      name: 'rohan-policy.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Insured: Rohan Patel'),
    },
    {
      name: 'mina-note.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Patient: Mina Shah'),
    },
  ])
  await page.getByRole('button', { name: 'Save and review files' }).click()
  await expect(page.getByRole('heading', { name: 'New person found' })).toBeVisible()
  await expect(page.getByLabel('Date of birth')).toHaveValue('2001-02-03')
  await expect(page.getByLabel('Sex')).toHaveValue('F')
  await expect(page.getByText('2 file(s) share this name.')).toBeVisible()
  await page.getByRole('button', { name: 'Create profile' }).click()

  await expect(page.getByText('New person found')).toBeVisible()
  await expect(page.getByText('Mina Shah')).toBeVisible()
  await page.getByLabel('This is an existing person').selectOption({ label: 'Nisha Patel' })
  await page.getByRole('button', { name: 'Save as an alias' }).click()

  await expect(page.getByText('New person found')).toBeVisible()
  await expect(page.getByText('Rohan Patel')).toBeVisible()
  await page.getByRole('button', { name: 'Skip' }).click()
  await page.getByRole('button', { name: 'Continue to batch review' }).click()
  await expect(page.getByRole('heading', { name: 'Uncertain' })).toBeVisible()
  await page.getByRole('link', { name: 'Review Inbox' }).click()
  await expectNoSeriousAxeViolations(page)
  await page.getByLabel('Person').selectOption({ label: 'Nisha Patel' })
  await page.getByRole('button', { name: 'Confirm', exact: true }).click()
  await expect(page.getByText('Document confirmed and filed.', { exact: true })).toBeVisible()
})

test('reads XLSX data inside ZIP on device and keeps the original archive', async ({ page }) => {
  await page.goto('/#/home')
  await page.getByRole('button', { name: 'Owner setup' }).click()
  await page.route('https://api.github.com/repos/familycare-home/vault-data', async (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        full_name: 'familycare-home/vault-data',
        private: true,
        permissions: { pull: true, push: true },
      }),
    }),
  )
  await page.getByLabel('Fine-grained token').fill('sample-token')
  await page.getByLabel('Confirm passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Test and save' }).click()
  await page.getByRole('link', { name: 'Add', exact: true }).first().click()

  const workbook = new JSZip()
  workbook.file('xl/sharedStrings.xml', '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>Patient: Kiran Patel</t></si><si><t>DOB: 1990-04-03</t></si><si><t>Sex: Male</t></si></sst>')
  workbook.file('xl/worksheets/sheet1.xml', '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c></row></sheetData></worksheet>')
  const workbookBytes = await workbook.generateAsync({ type: 'uint8array' })
  const wordDocument = new JSZip()
  wordDocument.file('word/document.xml', '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Visit: Follow-up note</w:t></w:r></w:p></w:body></w:document>')
  const wordBytes = await wordDocument.generateAsync({ type: 'uint8array' })
  const archive = new JSZip()
  archive.file('records/members.xlsx', workbookBytes, { binary: true })
  archive.file('records/note.docx', wordBytes, { binary: true })
  const archiveBytes = await archive.generateAsync({ type: 'uint8array' })
  await page.getByLabel('Choose files').setInputFiles({
    name: 'policy-bundle.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(archiveBytes),
  })
  await page.getByRole('button', { name: 'Save and review files' }).click()
  await expect(page.getByRole('heading', { name: 'New person found' })).toBeVisible()
  await expect(page.getByText('Kiran Patel')).toBeVisible()
  await expect(page.getByLabel('Date of birth')).toHaveValue('1990-04-03')
  await page.getByRole('button', { name: 'Skip' }).click()
  await page.getByRole('button', { name: 'Continue to batch review' }).click()
  await page.getByRole('link', { name: 'Review Inbox' }).click()
  await expect(page.getByText('policy-bundle.zip')).toBeVisible()
  await expect(page.getByText('Visit: Follow-up note')).toBeVisible()
})

test('insurance route saves and reloads an encrypted policy', async ({ page }) => {
  await page.goto('/#/home')
  await page.getByRole('button', { name: 'Owner setup' }).click()
  await page.route('https://api.github.com/repos/familycare-home/vault-data', async (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        full_name: 'familycare-home/vault-data',
        private: true,
        permissions: { pull: true, push: true },
      }),
    }),
  )
  await page.getByLabel('Fine-grained token').fill('sample-token')
  await page.getByLabel('Confirm passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Test and save' }).click()
  await page.goto('/#/person/new')
  await page.getByLabel('Full name').fill('Asha Sharma')
  await page.getByLabel('Relation').fill('Parent')
  await page.getByRole('button', { name: 'Save person' }).click()
  await expect(page.getByRole('heading', { name: 'Asha Sharma' })).toBeVisible()
  await page.goto('/#/person/new')
  await expect(page.getByLabel('Full name')).toBeVisible()
  await page.getByLabel('Full name').fill('Ramesh Sharma')
  await page.getByLabel('Relation').fill('Child')
  await page.getByRole('button', { name: 'Save person' }).click()

  await page.getByRole('link', { name: 'Add', exact: true }).first().click()
  await page.getByLabel('Choose files').setInputFiles({
    name: 'policy-summary.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Policy Schedule\nSum Insured: 500000'),
  })
  await page.getByRole('button', { name: 'Save and review files' }).click()
  await page.getByRole('button', { name: 'Continue to batch review' }).click()

  await page.getByRole('link', { name: 'Insurance' }).first().click()
  await expect(page.getByRole('heading', { name: 'Insurance' })).toBeVisible()
  await page.getByLabel('Insurer').fill('Example Health')
  await page.getByLabel('Plan name').fill('Family Cover')
  await page.getByLabel('Policy number').fill('SYNTHETIC-123')
  await page.getByLabel('Policy type').selectOption('floater')
  await page.getByLabel('Sum insured').fill('500000')
  await page.getByLabel('Start date').fill('2026-01-01')
  await page.getByLabel('End date').fill('2027-01-20')
  await page.getByLabel('Premium', { exact: true }).fill('20000')
  await page.getByLabel('Premium due date').fill('2027-01-10')
  await page.getByLabel('TPA').fill('Synthetic TPA')
  await page.getByLabel('Helpline').fill('18000000000')
  await page.getByLabel('Nominee').fill('Nisha Sharma')
  await page.getByLabel('Room rent limit').fill('Single private room')
  await page.getByLabel('Co-pay percentage').fill('10')
  await page.getByLabel('Policy holder').selectOption({ label: 'Asha Sharma' })
  await page.getByLabel('Covered: Ramesh Sharma').check()
  await page.getByRole('button', { name: 'Add waiting period' }).click()
  await page.getByLabel('Waiting period 1', { exact: true }).fill('Pre-existing conditions')
  await page.getByLabel('Waiting period end 1').fill('2027-01-01')
  await page.getByLabel('policy-summary.txt').check()
  const invalidFields = await page.locator('form :invalid').evaluateAll((controls) =>
    controls.map((control) => ({
      label: control.getAttribute('aria-label'),
      value: (control as HTMLInputElement).value,
    })),
  )
  expect(invalidFields).toEqual([])
  await page.getByRole('button', { name: 'Add policy' }).click()
  await expect(page.getByText('Policy saved encrypted.', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Example Health — Family Cover' })).toBeVisible()
  await expect(page.getByText('Covered: Asha Sharma, Ramesh Sharma')).toBeVisible()
  await page.getByLabel('Claim policy').selectOption({ label: 'Example Health — Family Cover' })
  await page.getByLabel('Claim person').selectOption({ label: 'Ramesh Sharma' })
  await page.getByLabel('Claim hospital').fill('Example Hospital')
  await page.getByLabel('Admission date').fill('2026-12-05')
  await page.getByLabel('Claimed amount').fill('12000')
  await page.getByLabel('Approved amount').fill('9000')
  await page.getByLabel('Claim status').selectOption('submitted')
  await page.getByLabel('Claim document: policy-summary.txt').check()
  await page.getByRole('button', { name: 'Save claim' }).click()
  await expect(page.getByText('Claim saved encrypted.', { exact: true })).toBeVisible()
  await page.getByLabel('Claim status').last().selectOption('paid')
  await page.getByLabel('Approved amount').last().fill('9500')
  await page.getByRole('button', { name: 'Save claim changes' }).click()
  await expect(page.getByText('Claim updated encrypted.', { exact: true })).toBeVisible()
  const matrix = page.getByRole('region', { name: 'Coverage matrix' })
  await expect(matrix.getByText('Policy sum insured: 500,000')).toHaveCount(2)
  await expect(matrix.getByText('Shared family floater amount; not an individual allocation.')).toHaveCount(2)
  await page.getByRole('link', { name: 'Policy details for Family Cover' }).click()
  await expect(page.getByRole('heading', { name: 'Example Health — Family Cover' })).toBeVisible()
  await expectNoSeriousAxeViolations(page)
  await expect(page.getByRole('link', { name: 'Call 18000000000' })).toHaveAttribute('href', 'tel:18000000000')
  await expect(page.getByText('Pre-existing conditions — until 2027-01-01')).toBeVisible()
  await expect(page.getByText('2027-01-10')).toBeVisible()
  await expect(page.getByText('policy-summary.txt')).toBeVisible()

  await page.getByRole('button', { name: 'Lock' }).click()
  await page.getByLabel('Passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByRole('heading', { name: 'Example Health — Family Cover' })).toBeVisible()
  await expect(page.getByText('Asha Sharma', { exact: true }).last()).toBeVisible()
  await expect(page.getByText('Ramesh Sharma', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Back to Insurance' }).click()
  await expect(page.getByLabel('Claim status').last()).toHaveValue('paid')
  await expect(page.getByLabel('Claimed amount').last()).toHaveValue('12000')
  await expect(page.getByLabel('Approved amount').last()).toHaveValue('9500')
  await expect(page.getByLabel('Claim document: policy-summary.txt').last()).toBeChecked()
  await page.goto('/#/home')
  await expect(page.getByText('Example Health — Family Cover: Premium on 2027-01-10')).toBeVisible()
  await expect(page.getByText('Example Health — Family Cover: Renewal on 2027-01-20')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Download reminders (.ics)' })).toBeVisible()
})

test('health views file edited labs, filter timelines, manage medications, and print an emergency card', async ({ page }) => {
  await page.goto('/#/home')
  await page.getByRole('button', { name: 'Owner setup' }).click()
  await page.route('https://api.github.com/repos/familycare-home/vault-data', async (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        full_name: 'familycare-home/vault-data',
        private: true,
        permissions: { pull: true, push: true },
      }),
    }),
  )
  await page.getByLabel('Fine-grained token').fill('sample-token')
  await page.getByLabel('Confirm passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Test and save' }).click()

  await page.goto('/#/person/new')
  await page.getByLabel('Full name').fill('Asha Sharma')
  await page.getByLabel('Relation').fill('Parent')
  await page.getByLabel('Blood group').selectOption('A+')
  await page.getByLabel('Allergies').fill('Penicillin, Peanuts')
  await page.getByLabel('Active conditions').fill('Asthma')
  await page.getByLabel('Emergency contacts').fill('Ravi Sharma | 555-0100')
  await page.getByRole('button', { name: 'Save person' }).click()

  await page.getByRole('link', { name: 'Add', exact: true }).first().click()
  await page.getByLabel('Choose files').setInputFiles({
    name: 'lab-report.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Patient: Asha Sharma\nReport date: 2024-01-03\nHbA1c Reference range: 4.0-5.6 %'),
  })
  await page.getByRole('button', { name: 'Save and review files' }).click()
  await expect(page.getByRole('heading', { name: 'New person review' })).toBeVisible()
  await page.getByRole('link', { name: 'Open Review Inbox' }).click()
  await page.getByRole('button', { name: 'Add lab value' }).click()
  await expect(page.getByLabel('Lab test 1')).toBeVisible()
  await page.getByLabel('Person').selectOption({ label: 'Asha Sharma' })
  await page.getByLabel('Lab test 1').fill('HbA1c')
  await page.getByLabel('Lab value 1').fill('6.1')
  await page.getByLabel('Lab unit 1').fill('%')
  await page.getByLabel('Lab range 1').fill('4.0-5.6 %')
  await page.getByRole('button', { name: 'Confirm', exact: true }).click()
  await expect(page.getByText('Document confirmed and filed.', { exact: true })).toBeVisible()

  await page.goto('/#/home')
  await page.getByRole('heading', { name: 'Asha Sharma' }).click()
  await expect(page.getByText('Allergies: Penicillin, Peanuts')).toBeVisible()
  await expect(page.getByText('Conditions: Asthma')).toBeVisible()
  await expect(page.getByText('Emergency contact: Ravi Sharma — 555-0100')).toBeVisible()
  await expect(page.getByText('lab-report.txt')).toBeVisible()
  await page.getByLabel('Search timeline').fill('HbA1c')
  await expect(page.getByText('lab-report.txt')).toBeVisible()
  await page.getByLabel('Search timeline').fill('does not match')
  await expect(page.getByText('No filed records match these filters.')).toBeVisible()
  await page.getByRole('button', { name: 'Print emergency card' }).click()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.emergency-card')).toHaveCSS('position', 'absolute')
  await page.emulateMedia({ media: 'screen' })

  await page.goto('/#/health')
  await expect(page.getByRole('heading', { name: 'HbA1c (%)' })).toBeVisible()
  await expect(page.getByRole('cell', { name: '6.1 %' })).toBeVisible()
  await page.getByLabel('Medication name').fill('Example medicine')
  await page.getByLabel('Medication dose').fill('5 mg')
  await page.getByLabel('Medication frequency').fill('Once daily')
  await page.getByLabel('Medication start').fill('2026-01-01')
  await page.getByLabel('Medication end').fill('2026-02-01')
  await page.getByRole('button', { name: 'Save medication' }).click()
  await expect(page.getByText('Example medicine — 5 mg, Once daily')).toBeVisible()
})

test('invite verifies a member token, pulls the fixed vault, and keeps viewer access read-only', async ({ page, browser }) => {
  await page.goto('/#/home')
  await page.getByRole('button', { name: 'Owner setup' }).click()
  await page.route('https://api.github.com/repos/familycare-home/vault-data', async (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        full_name: 'familycare-home/vault-data',
        private: true,
        permissions: { pull: true, push: true },
      }),
    }),
  )
  await page.getByLabel('Fine-grained token').fill('owner-token')
  await page.getByLabel('Confirm passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Test and save' }).click()

  await page.goto('/#/more')
  await page.getByRole('link', { name: 'Family members' }).click()
  await page.getByLabel('New member name').fill('Ravi')
  await page.getByLabel('New member role').selectOption('viewer')
  await page.getByLabel('Member token expiry').fill('2027-01-01')
  await page.getByRole('button', { name: 'Save member' }).click()
  await expect(page.getByRole('heading', { name: 'Ravi' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'GitHub token settings' })).toBeVisible()
  await page.getByRole('button', { name: 'Remove member' }).click()
  await page.getByLabel('Member removal confirmation').fill('Ravi')
  await page.getByRole('button', { name: 'Remove member record' }).click()
  await expect(page.getByText('Member record removed. Revoke their GitHub token to end repository access.')).toBeVisible()

  await page.unroute('https://api.github.com/repos/familycare-home/vault-data')
  await page.route('https://api.github.com/repos/familycare-home/vault-data', async (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        full_name: 'familycare-home/vault-data',
        private: true,
        permissions: { pull: true, push: false },
      }),
    }),
  )
  await page.goto('/#/more')
  await page.getByRole('link', { name: 'Invite member' }).click()
  await page.getByLabel('Member name').fill('Ravi')
  await page.getByLabel('Member fine-grained token').fill('viewer-token')
  await page.getByLabel('Member role').selectOption('viewer')
  await page.getByRole('button', { name: 'Verify token and generate invite' }).click()
  await expect(page.getByText('Member token verified for the fixed family vault.')).toBeVisible()
  const code = await page.locator('strong').innerText()
  const inviteLink = await page.getByLabel('Share this invite link').inputValue()
  expect(inviteLink).toContain('#/join/')

  const viewerContext = await browser.newContext()
  const viewerPage = await viewerContext.newPage()
  let initialSnapshotFetched = false
  const viewerApiUrls: string[] = []
  await viewerPage.route('https://api.github.com/**', async (route) => {
    const url = route.request().url()
    viewerApiUrls.push(url)
    if (url.includes('/git/ref/')) {
      await route.fulfill({ status: 200, json: { object: { sha: 'commit-sha' } } })
    } else if (url.includes('/git/commits/')) {
      await route.fulfill({ status: 200, json: { tree: { sha: 'tree-sha' } } })
    } else if (url.includes('/git/trees/')) {
      initialSnapshotFetched = true
      await route.fulfill({ status: 200, json: { truncated: false, tree: [] } })
    } else {
      await route.fulfill({
        status: 200,
        json: { full_name: 'familycare-home/vault-data', private: true, permissions: { pull: true, push: false } },
      })
    }
  })
  await viewerPage.goto(inviteLink)
  await viewerPage.getByLabel('Six-word code').fill(code)
  await viewerPage.getByLabel('New passphrase').fill('viewer mango river lantern')
  await viewerPage.getByRole('button', { name: 'Join vault' }).click()
  await expect(viewerPage.getByRole('button', { name: 'Lock' })).toBeVisible()
  await expectNoSeriousAxeViolations(viewerPage)
  expect(initialSnapshotFetched, viewerApiUrls.join('\n')).toBe(true)
  expect(viewerPage.url()).not.toContain('#/join/')
  await expect(viewerPage.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Add', exact: true })).toHaveCount(0)
  await viewerPage.goto(`${new URL(inviteLink).origin}/#/person/new`)
  await expect(viewerPage.getByRole('heading', { name: 'Read-only access' })).toBeVisible()
  await expect(viewerPage.getByRole('button', { name: 'Save person' })).toHaveCount(0)
  await viewerContext.close()
})

test('two devices show both conflicting versions and require an explicit choice', async ({ page, browser }) => {
  await page.goto('/#/home')
  await page.getByRole('button', { name: 'Owner setup' }).click()
  await page.getByLabel('Fine-grained token').fill('owner-token')
  await page.getByLabel('Confirm passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Test and save' }).click()
  await page.goto('/#/person/new')
  await page.getByLabel('Full name').fill('Ramesh Kumar Sharma')
  await page.getByLabel('Relation').fill('Father')
  await page.getByRole('button', { name: 'Save person' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Synced. 1 change(s) sent' })).toBeVisible()

  await page.goto('/#/more')
  await page.getByRole('link', { name: 'Invite member' }).click()
  await page.getByLabel('Member name').fill('Arjun Sharma')
  await page.getByLabel('Member fine-grained token').fill('member-token')
  await page.getByLabel('Member role').selectOption('editor')
  await page.getByRole('button', { name: 'Verify token and generate invite' }).click()
  const code = await page.locator('strong').innerText()
  const inviteLink = await page.getByLabel('Share this invite link').inputValue()

  const memberContext = await browser.newContext()
  const memberPage = await memberContext.newPage()
  const apiHandler = githubRoutes.get(page)
  if (!apiHandler) throw new Error('Shared fake GitHub service was not initialized.')
  await memberPage.route('https://api.github.com/**', apiHandler)
  await memberPage.goto(inviteLink)
  await memberPage.getByLabel('Six-word code').fill(code)
  await memberPage.getByLabel('New passphrase').fill('member mango river lantern')
  await memberPage.getByRole('button', { name: 'Join vault' }).click()
  await expect(memberPage.getByRole('button', { name: 'Lock' })).toBeVisible()

  await page.goto('/#/home')
  await page.getByRole('heading', { name: 'Ramesh Kumar Sharma' }).click()
  await page.getByRole('link', { name: 'Edit profile' }).click()
  await page.getByLabel('Relation').fill('Guardian A')
  await page.getByRole('button', { name: 'Save person' }).click()

  await memberPage.goto('/#/home')
  await memberPage.getByRole('heading', { name: 'Ramesh Kumar Sharma' }).click()
  await memberPage.getByRole('link', { name: 'Edit profile' }).click()
  await memberPage.getByLabel('Relation').fill('Guardian B')
  await memberPage.getByRole('button', { name: 'Save person' }).click()
  await memberPage.getByRole('button', { name: 'Sync now' }).click()
  await expect(memberPage.getByRole('status').filter({ hasText: 'Synced. 1 change(s) sent' })).toBeVisible()

  await page.getByRole('button', { name: 'Sync now' }).click()
  await expect(page.getByRole('heading', { name: 'Sync conflict' })).toBeVisible()
  await expect(page.getByText(/Guardian A/)).toBeVisible()
  await expect(page.getByText(/Guardian B/)).toBeVisible()
  await expectNoSeriousAxeViolations(page)
  await page.getByRole('button', { name: 'Keep mine' }).click()
  await page.getByRole('button', { name: 'Confirm mine' }).click()
  await expect(page.getByRole('heading', { name: 'FamilyCare', level: 1 })).toBeVisible()
  await page.getByRole('heading', { name: 'Ramesh Kumar Sharma' }).click()
  await expect(page.getByText('Guardian A', { exact: true })).toBeVisible()
  await memberContext.close()
})
