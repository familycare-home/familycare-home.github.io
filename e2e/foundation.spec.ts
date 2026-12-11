import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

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
  await expect(page.getByRole('heading', { name: 'FamilyCare' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).first()).toBeVisible()

  await page.screenshot({
    path: `test-results/familycare-${test.info().project.name}.png`,
    fullPage: true,
  })

  expect(consoleErrors).toEqual([])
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
  await expect(page.getByRole('heading', { name: 'FamilyCare' })).toBeVisible()

  await page.getByRole('button', { name: 'Lock' }).click()
  await page.getByLabel('Passphrase').fill('wrong passphrase')
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByRole('alert')).toContainText('Wrong passphrase')

  await page.getByLabel('Passphrase').fill('mango river lantern copper seven')
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByRole('heading', { name: 'FamilyCare' })).toBeVisible()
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
  await expect(page.getByRole('heading', { name: 'FamilyCare' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Ramesh Kumar Sharma' })).toBeVisible()
})

test('passes basic accessibility scan', async ({ page }) => {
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
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations.filter((violation) =>
    ['serious', 'critical'].includes(violation.impact ?? ''),
  )).toEqual([])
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
