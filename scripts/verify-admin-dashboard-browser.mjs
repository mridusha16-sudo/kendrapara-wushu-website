import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  associationAdminPermissions,
  delegatedRolePermissions,
  platformAdminPermissions,
} from '../server/src/utils/rolePermissions.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const client = join(root, 'client')
const vite = join(client, 'node_modules', 'vite', 'bin', 'vite.js')
const require = createRequire(import.meta.url)
const { chromium } = require('../client/node_modules/playwright')
const url = 'http://127.0.0.1:4177/admin/'
const profiles = [
  {
    role: 'platform-admin',
    permissions: platformAdminPermissions,
    resource: 'events',
    label: 'Events',
  },
  {
    role: 'association-admin',
    permissions: associationAdminPermissions,
    resource: 'events',
    label: 'Events',
  },
  {
    role: 'Media Volunteer',
    permissions: delegatedRolePermissions['Media Volunteer'],
    resource: 'videos',
    label: 'Videos',
  },
  {
    role: 'Coach',
    permissions: delegatedRolePermissions.Coach,
    resource: 'events',
    label: 'Events',
  },
  {
    role: 'Office Helper',
    permissions: delegatedRolePermissions['Office Helper'],
    resource: 'news',
    label: 'News Items',
  },
]
const preview = spawn(
  process.execPath,
  [vite, 'preview', '--host', '127.0.0.1', '--port', '4177', '--strictPort'],
  { cwd: client, stdio: 'ignore', windowsHide: true },
)
let browser
try {
  await waitForPreview()
  browser = await chromium.launch({ headless: true })
  for (const profile of profiles) {
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 1365, height: 900 },
    ]) {
      for (const theme of ['light', 'dark']) {
        await verifyRetry(profile, viewport, theme)
      }
    }
  }
} finally {
  await browser?.close()
  preview.kill()
}

async function verifyRetry(profile, viewport, theme) {
  const page = await browser.newPage({ viewport })
  const errors = []
  const requested = []
  let failing = true
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(
    (value) => localStorage.setItem('theme', value),
    theme,
  )
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({
      json: {
        email: 'dashboard@example.test',
        fullName: 'Test User',
        role: profile.role,
        roles: [profile.role],
        isPlatformAdmin: profile.role === 'platform-admin',
        permissions: profile.permissions,
      },
    }),
  )
  await page.route('**/api/admin/content/**', (route) => {
    const resource = new URL(route.request().url()).pathname.split('/').at(-1)
    requested.push(`${resource}.view`)
    if (resource === profile.resource && failing)
      return route.fulfill({ status: 503, json: { error: 'Test failure' } })
    return route.fulfill({ json: { items: [], total: 7, page: 1 } })
  })
  await page.route('**/api/auth/messages*', (route) => {
    requested.push('messages.view')
    return route.fulfill({ json: { items: [], total: 7, page: 1 } })
  })
  try {
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.evaluate((value) => {
      document.documentElement.dataset.theme = value
    }, theme)
    const error = page.getByRole('alert')
    await error.getByText('Some dashboard counts are unavailable.').waitFor()
    const card = page.locator('.admin-stat-card').filter({
      has: page.locator('.admin-stat-label').getByText(profile.label, {
        exact: true,
      }),
    })
    assert.equal(await card.locator('.admin-stat-value').textContent(), '—')
    assert.equal(
      await page.locator('.admin-stat-total .admin-stat-value').textContent(),
      '—',
    )
    assert.ok(
      requested.every((permission) => profile.permissions.includes(permission)),
      `${profile.role} requested a forbidden dashboard resource`,
    )
    failing = false
    await error.getByRole('button', { name: 'Retry loading counts' }).focus()
    await page.keyboard.press('Enter')
    await card.getByText('7', { exact: true }).waitFor()
    assert.equal(await page.getByRole('alert').count(), 0)
    const width = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }))
    assert.ok(width.content <= width.viewport + 1)
    assert.deepEqual(errors, [])
    console.log(`PASS dashboard retry ${profile.role} ${viewport.width} ${theme}`)
  } finally {
    await page.close()
  }
}

async function waitForPreview() {
  const deadline = Date.now() + 15000
  while (Date.now() < deadline) {
    if (preview.exitCode !== null)
      throw new Error(`Vite preview exited with ${preview.exitCode}.`)
    try {
      if ((await fetch(url)).ok) return
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 150))
    }
  }
  throw new Error('Admin preview did not start in time.')
}
