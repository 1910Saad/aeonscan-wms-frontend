import { expect, test, type Page, type Route } from '@playwright/test'
import type {
  AuthUser,
  ManagedUser,
  Pallet,
  Shuttle,
  WarehouseLocation,
} from '../src/types/api'

const accessToken = 'playwright-access-token'
const refreshToken = 'playwright-refresh-token'

function makeLocations(): WarehouseLocation[] {
  return Array.from({ length: 5 }, (_, rowIndex) =>
    ['A', 'B', 'C', 'D', 'E'].map((column) => {
      const row = rowIndex + 1
      const code = `${column}${row}`
      const pallet: Pallet | null =
        code === 'C2'
          ? {
              pallet_number: 'PALLET-200',
              barcode: 'BARCODE-200',
              product_name: 'Industrial fasteners',
              quantity: 36,
              created_at: '2026-11-29T08:30:00Z',
            }
          : null
      return {
        code,
        row,
        column,
        is_transfer_point: code === 'A1',
        pallet,
      }
    }),
  ).flat()
}

function getStats(locations: WarehouseLocation[]) {
  const occupied = locations.filter(
    (location) => !location.is_transfer_point && location.pallet,
  ).length
  return {
    occupied_locations: occupied,
    free_locations: 24 - occupied,
    occupancy_percentage: Math.round((occupied / 24) * 10000) / 100,
  }
}

async function mockApi(
  page: Page,
  role: AuthUser['role'],
  expireInitialWarehouseRequest = false,
) {
  const user: AuthUser = {
    id: role === 'ADMIN' ? 1 : role === 'AUDITOR' ? 2 : 3,
    username: `demo_${role.toLowerCase()}`,
    role,
    is_active: true,
  }
  const locations = makeLocations()
  const shuttles: Shuttle[] = [
    { identifier: 'SH-001', status: 'IDLE', battery_percentage: 92 },
  ]
  const users: ManagedUser[] = [
    { id: 1, username: 'demo_admin', role: 'ADMIN', is_active: true },
    { id: 2, username: 'demo_auditor', role: 'AUDITOR', is_active: true },
    { id: 3, username: 'demo_technician', role: 'TECHNICIAN', is_active: true },
  ]
  const calls = { loads: 0, unloads: 0, refreshes: 0 }
  let mapRequests = 0

  await page.route('http://127.0.0.1:8000/api/**', async (route: Route) => {
    const request = route.request()
    const { pathname } = new URL(request.url())
    const method = request.method()
    const json = (body: unknown, status = 200) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify(body),
      })

    if (method === 'POST' && pathname.endsWith('/auth/login/')) {
      return json({ access: accessToken, refresh: refreshToken, user })
    }
    if (method === 'POST' && pathname.endsWith('/auth/refresh/')) {
      calls.refreshes += 1
      return json({ access: accessToken })
    }
    if (method === 'GET' && pathname.endsWith('/auth/me/')) {
      return json(user)
    }
    if (method === 'GET' && pathname.endsWith('/warehouse/map/')) {
      mapRequests += 1
      if (expireInitialWarehouseRequest && mapRequests === 1) {
        return json({ detail: 'Token is invalid or expired.' }, 401)
      }
      return json({ locations })
    }
    if (method === 'GET' && pathname.endsWith('/warehouse/stats/')) {
      return json(getStats(locations))
    }
    if (method === 'GET' && pathname.includes('/warehouse/locations/')) {
      const code = pathname.split('/').filter(Boolean).at(-1)?.toUpperCase()
      const location = locations.find((item) => item.code === code)
      return location ? json(location) : json({ detail: 'Not found.' }, 404)
    }
    if (method === 'POST' && pathname.endsWith('/warehouse/load/')) {
      calls.loads += 1
      const payload = request.postDataJSON() as {
        pallet_number: string
        barcode: string
        product_name: string
        quantity: number
        location_code: string
      }
      const destination = locations.find((item) => item.code === payload.location_code)
      if (destination) {
        destination.pallet = {
          ...payload,
          created_at: '2026-11-30T08:30:00Z',
        }
      }
      return json({ message: 'Pallet loaded successfully.' }, 201)
    }
    if (method === 'POST' && pathname.endsWith('/warehouse/unload/')) {
      calls.unloads += 1
      const payload = request.postDataJSON() as { location_code: string }
      const location = locations.find((item) => item.code === payload.location_code)
      if (location) location.pallet = null
      return json({
        message: 'Pallet unloaded successfully.',
        returned_to_location: 'A1',
      })
    }
    if (method === 'GET' && pathname.endsWith('/dashboard/summary/')) {
      return json(getStats(locations))
    }
    if (method === 'GET' && pathname.endsWith('/dashboard/occupancy-history/')) {
      return json(
        Array.from({ length: 7 }, (_, index) => ({
          date: `2026-11-${String(24 + index).padStart(2, '0')}`,
          occupied_count: 5 + index,
          free_count: 19 - index,
        })),
      )
    }
    if (method === 'GET' && pathname.endsWith('/shuttle/')) {
      return json(shuttles)
    }
    if (method === 'GET' && pathname.endsWith('/users/')) {
      return json(users)
    }
    if (method === 'POST' && pathname.endsWith('/users/')) {
      const payload = request.postDataJSON() as {
        username: string
        role: 'AUDITOR' | 'TECHNICIAN'
      }
      const created: ManagedUser = {
        id: users.length + 1,
        username: payload.username,
        role: payload.role,
        is_active: true,
      }
      users.push(created)
      return json(created, 201)
    }
    return json({ detail: `Unhandled mock API route: ${method} ${pathname}` }, 404)
  })

  return { calls, locations }
}

async function signInAs(page: Page, role: AuthUser['role']) {
  await page.goto('/login')
  await page.getByLabel('Username').fill(`demo_${role.toLowerCase()}`)
  await page.getByLabel('Password').fill('test-password')
  await page.getByRole('button', { name: 'Sign in to operations' }).click()
}

test('signs in and shows navigation for the authenticated admin', async ({ page }) => {
  await mockApi(page, 'ADMIN')
  await signInAs(page, 'ADMIN')

  await expect(page.getByRole('heading', { name: 'Operations at a glance' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Primary navigation' }).getByText('Dashboard')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Primary navigation' }).getByText('User management')).toBeVisible()
  await expect(page.getByText('24', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Load pallet' })).toBeVisible()
})

test('technician sees the live warehouse grid and pallet details', async ({ page }) => {
  await mockApi(page, 'TECHNICIAN')
  await signInAs(page, 'TECHNICIAN')

  await expect(page.getByRole('heading', { name: 'Warehouse map' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'A1, transfer point' })).toBeVisible()
  await expect(page.getByRole('button', { name: /C2, occupied, PALLET-200/ })).toBeVisible()
  await page.getByRole('button', { name: /C2, occupied/ }).click()
  await expect(page.getByText('Industrial fasteners')).toBeVisible()
  await expect(page.getByText('BARCODE-200')).toBeVisible()

  const navigation = page.getByRole('navigation', { name: 'Primary navigation' })
  await expect(navigation.getByText('Warehouse')).toBeVisible()
  await expect(navigation.getByText('Shuttle')).toBeVisible()
  await expect(navigation.getByText('Dashboard')).toHaveCount(0)
  await expect(navigation.getByText('User management')).toHaveCount(0)
})

test('refreshes an expired access token before retrying warehouse requests', async ({ page }) => {
  const { calls } = await mockApi(page, 'TECHNICIAN', true)
  await signInAs(page, 'TECHNICIAN')

  await expect(page.getByRole('button', { name: 'A1, transfer point' })).toBeVisible()
  expect(calls.refreshes).toBe(1)
})

test('technician can load a pallet and sees backend success feedback', async ({ page }) => {
  const { calls } = await mockApi(page, 'TECHNICIAN')
  await signInAs(page, 'TECHNICIAN')
  await page.getByRole('button', { name: 'Load pallet' }).click()

  await page.getByLabel('Pallet number').fill('PALLET-300')
  await page.getByLabel('Barcode').fill('BARCODE-300')
  await page.getByLabel('Product name').fill('Steel brackets')
  await page.getByLabel('Quantity').fill('48')
  await page.getByLabel('Destination location').selectOption('E5')
  await page.getByRole('button', { name: 'Confirm load' }).click()

  await expect(page.getByRole('status').getByText('Pallet loaded into E5.')).toBeVisible()
  expect(calls.loads).toBe(1)
  await expect(page.getByRole('button', { name: /E5, occupied, PALLET-300/ })).toBeVisible()
})

test('technician confirms before unloading an occupied pallet', async ({ page }) => {
  const { calls } = await mockApi(page, 'TECHNICIAN')
  await signInAs(page, 'TECHNICIAN')
  await page.getByRole('button', { name: /C2, occupied/ }).click()
  await page.getByRole('button', { name: 'Unload pallet' }).click()

  const dialog = page.getByRole('dialog', { name: 'Confirm pallet unload' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByText('PALLET-200')).toBeVisible()
  await dialog.getByRole('button', { name: 'Confirm unload' }).click()

  await expect(page.getByRole('status').getByText(/returned to transfer point A1/)).toBeVisible()
  expect(calls.unloads).toBe(1)
  await expect(page.getByRole('button', { name: /C2, free/ })).toBeVisible()
})

test('auditor sees dashboard navigation but cannot access user management', async ({ page }) => {
  await mockApi(page, 'AUDITOR')
  await signInAs(page, 'AUDITOR')

  const navigation = page.getByRole('navigation', { name: 'Primary navigation' })
  await expect(page.getByRole('heading', { name: 'Operations at a glance' })).toBeVisible()
  await expect(navigation.getByText('Dashboard')).toBeVisible()
  await expect(navigation.getByText('Warehouse')).toBeVisible()
  await expect(navigation.getByText('Shuttle')).toBeVisible()
  await expect(navigation.getByText('User management')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Load pallet' })).toHaveCount(0)

  await page.goto('/users')
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByRole('heading', { name: 'Operations at a glance' })).toBeVisible()
})

test('unauthenticated users are redirected to login', async ({ page }) => {
  await page.goto('/warehouse')

  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
})

test('shuttle page displays live identifier, status and battery level', async ({ page }) => {
  await mockApi(page, 'AUDITOR')
  await signInAs(page, 'AUDITOR')
  await page.getByRole('navigation', { name: 'Primary navigation' }).getByText('Shuttle').click()

  await expect(page.getByRole('heading', { name: 'Shuttle status' })).toBeVisible()
  await expect(page.getByText('SH-001')).toBeVisible()
  await expect(page.getByText('92%')).toBeVisible()
  await expect(page.getByRole('progressbar', { name: 'Battery 92%' })).toBeVisible()
})

test('admin can create a managed auditor account', async ({ page }) => {
  await mockApi(page, 'ADMIN')
  await signInAs(page, 'ADMIN')
  await page.getByRole('navigation', { name: 'Primary navigation' }).getByText('User management').click()
  await page.getByRole('button', { name: 'Add user' }).click()

  await page.getByLabel('Username').fill('new_auditor')
  await page.getByLabel('Role').selectOption('AUDITOR')
  await page.getByLabel('Temporary password').fill('SafePassword-984!')
  await page.getByRole('button', { name: 'Create account' }).click()

  await expect(page.getByRole('status').getByText('User account created.')).toBeVisible()
  await expect(page.getByText('new_auditor')).toBeVisible()
})
