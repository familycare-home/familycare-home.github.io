import { expect, test } from '@playwright/test'

test('responsive shell loads without console errors', async ({ page }) => {
  const consoleErrors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })

  await page.goto('/#/home')
  await expect(page.getByRole('heading', { name: 'FamilyCare' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).first()).toBeVisible()

  await page.screenshot({
    path: `test-results/familycare-${test.info().project.name}.png`,
    fullPage: true,
  })

  expect(consoleErrors).toEqual([])
})
