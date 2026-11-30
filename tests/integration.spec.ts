import { randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'

const apiBaseUrl =
  process.env.API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  'http://127.0.0.1:8123/api'

function requiredEnvironmentValue(name: string) {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Set ${name} to run live WMS integration tests.`)
  }
  return value
}

async function signIn(
  page: Page,
  role: 'ADMIN' | 'AUDITOR' | 'TECHNICIAN',
) {
  await page.goto('/login')
  await page.getByLabel('Username').fill(
    requiredEnvironmentValue(`EVAL_${role}_USERNAME`),
  )
  await page.getByLabel('Password').fill(
    requiredEnvironmentValue(`EVAL_${role}_PASSWORD`),
  )
  await page.getByRole('button', { name: 'Sign in to operations' }).click()
}

async function authenticatedApiStatus(
  page: Page,
  path: string,
  method: 'GET' | 'POST',
) {
  return page.evaluate(
    async ({ apiUrl, requestPath, requestMethod }) => {
      const accessToken = localStorage.getItem('aeonscan.access')
      const response = await fetch(`${apiUrl}${requestPath}`, {
        method: requestMethod,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          ...(requestMethod === 'POST'
            ? { 'Content-Type': 'application/json' }
            : {}),
        },
        ...(requestMethod === 'POST' ? { body: '{}' } : {}),
      })
      return response.status
    },
    { apiUrl: apiBaseUrl, requestPath: path, requestMethod: method },
  )
}

test('admin signs in and creates a managed user through Django', async ({ page }) => {
  await signIn(page, 'ADMIN')

  await expect(
    page.getByRole('heading', { name: 'Operations at a glance' }),
  ).toBeVisible()
  await page
    .getByRole('navigation', { name: 'Primary navigation' })
    .getByText('User management')
    .click()
  await expect(
    page.getByRole('heading', { name: 'User management', level: 2 }),
  ).toBeVisible()

  const username = `live_auditor_${randomUUID().slice(0, 8)}`
  await page.getByRole('button', { name: 'Add user' }).click()
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Role').selectOption('AUDITOR')
  await page
    .getByLabel('Temporary password')
    .fill(`Live!9-${randomUUID()}`)
  await page.getByRole('button', { name: 'Create account' }).click()

  await expect(page.getByRole('status')).toContainText('User account created.')
  await expect(page.getByText(username)).toBeVisible()
})

test('auditor views the dashboard but Django rejects stock operations', async ({
  page,
}) => {
  await signIn(page, 'AUDITOR')

  await expect(
    page.getByRole('heading', { name: 'Operations at a glance' }),
  ).toBeVisible()
  await expect(
    page.getByRole('navigation', { name: 'Primary navigation' }).getByText('Dashboard'),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Load pallet' })).toHaveCount(0)
  await expect(
    page.getByRole('navigation', { name: 'Primary navigation' }).getByText('User management'),
  ).toHaveCount(0)
  expect(
    await authenticatedApiStatus(page, '/warehouse/load/', 'POST'),
  ).toBe(403)
})

test('technician views seeded pallet data and transactionally loads then unloads', async ({
  page,
}) => {
  await signIn(page, 'TECHNICIAN')

  await expect(
    page.getByRole('heading', { name: 'Warehouse map', level: 2 }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'A1, transfer point' }),
  ).toBeVisible()
  await page.getByRole('button', { name: /B1, occupied/ }).click()
  await expect(page.getByText('Sample fasteners')).toBeVisible()
  await expect(page.getByText('DEMO-BARCODE-001')).toBeVisible()
  expect(await authenticatedApiStatus(page, '/users/', 'GET')).toBe(403)

  await page.goto('/users')
  await expect(page).toHaveURL(/\/warehouse$/)
  await expect(
    page.getByRole('heading', { name: 'Warehouse map', level: 2 }),
  ).toBeVisible()

  const palletNumber = `LIVE-${randomUUID().slice(0, 8)}`
  await page.getByRole('button', { name: 'Load pallet' }).click()
  await page.getByLabel('Pallet number').fill(palletNumber)
  await page.getByLabel('Barcode').fill(`LIVE-BAR-${randomUUID()}`)
  await page.getByLabel('Product name').fill('Live integration sample')
  await page.getByLabel('Quantity').fill('11')
  await page.getByLabel('Destination location').selectOption('E5')
  await page.getByRole('button', { name: 'Confirm load' }).click()

  await expect(
    page.getByRole('status').getByText('Pallet loaded into E5.'),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: new RegExp(`E5, occupied, ${palletNumber}`) }),
  ).toBeVisible()
  await expect(page.getByText('4 occupied')).toBeVisible()

  await page.getByRole('button', { name: new RegExp(`E5, occupied, ${palletNumber}`) }).click()
  await page.getByRole('button', { name: 'Unload pallet' }).click()
  const confirmation = page.getByRole('dialog', { name: 'Confirm pallet unload' })
  await expect(confirmation).toBeVisible()
  await confirmation.getByRole('button', { name: 'Confirm unload' }).click()

  await expect(
    page.getByRole('status').getByText(/returned to transfer point A1/),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'E5, free' })).toBeVisible()
  await expect(page.getByText('3 occupied')).toBeVisible()
})

test('technician session refreshes an invalid access token against Django', async ({
  page,
}) => {
  await signIn(page, 'TECHNICIAN')
  await expect(
    page.getByRole('heading', { name: 'Warehouse map', level: 2 }),
  ).toBeVisible()

  const refreshResponse = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' &&
      response.url().endsWith('/auth/refresh/'),
  )
  await page.evaluate(() => {
    localStorage.setItem('aeonscan.access', 'invalid.integration.access.token')
  })
  await page
    .getByRole('navigation', { name: 'Primary navigation' })
    .getByText('Shuttle')
    .click()

  expect((await refreshResponse).status()).toBe(200)
  await expect(
    page.getByRole('heading', { name: 'Shuttle status', level: 2 }),
  ).toBeVisible()
  await page
    .getByRole('navigation', { name: 'Primary navigation' })
    .getByText('Warehouse')
    .click()
  await expect(page.getByRole('button', { name: 'A1, transfer point' })).toBeVisible()
})
