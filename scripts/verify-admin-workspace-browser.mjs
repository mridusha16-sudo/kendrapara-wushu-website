import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { associationAdminPermissions } from '../server/src/utils/rolePermissions.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const client = join(root, 'client')
const vite = join(client, 'node_modules', 'vite', 'bin', 'vite.js')
const require = createRequire(import.meta.url)
const { chromium } = require('../client/node_modules/playwright')
const url = 'http://127.0.0.1:4178/admin/'
const preview = spawn(
  process.execPath,
  [vite, 'preview', '--host', '127.0.0.1', '--port', '4178', '--strictPort'],
  { cwd: client, stdio: 'ignore', windowsHide: true },
)
let browser
try {
  await waitForPreview()
  browser = await chromium.launch({ headless: true })
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 760, height: 900 },
    { width: 768, height: 1024 },
    { width: 1365, height: 900 },
  ]) {
    for (const theme of ['light', 'dark']) await verifyWorkspace(viewport, theme)
  }
} finally {
  await browser?.close()
  preview.kill()
}

async function verifyWorkspace(viewport, theme) {
  const page = await browser.newPage({ viewport })
  const errors = []
  let slowSecondPage = false
  let failingList = false
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(
    (value) => localStorage.setItem('theme', value),
    theme,
  )
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({
      json: {
        email: 'admin@example.test',
        fullName: 'Test Admin',
        role: 'association-admin',
        roles: ['association-admin'],
        permissions: associationAdminPermissions,
      },
    }),
  )
  await page.route('**/api/admin/content/**', async (route) => {
    const request = route.request()
    const requestUrl = new URL(request.url())
    if (request.method() !== 'GET')
      return route.fulfill({ status: 500, json: { error: 'PRIVATE TEST ERROR' } })
    if (requestUrl.pathname.endsWith('/news')) {
      if (failingList)
        return route.fulfill({ status: 500, json: { error: 'PRIVATE TEST ERROR' } })
      const currentPage = Number(requestUrl.searchParams.get('page') || 1)
      if (currentPage === 2 && slowSecondPage) {
        slowSecondPage = false
        await new Promise((resolve) => setTimeout(resolve, 600))
      }
      return route.fulfill({
        json: {
          items: [
            {
              id: `news-${currentPage}`,
              headline: `Test news page ${currentPage}`,
              visible: true,
              displayOrder: currentPage,
            },
          ],
          total: 45,
          page: currentPage,
          pageSize: 20,
        },
      })
    }
    return route.fulfill({ json: { items: [], total: 0, page: 1 } })
  })
  await page.route('**/api/auth/messages*', (route) =>
    route.fulfill({ json: { items: [], total: 0, page: 1 } }),
  )
  try {
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.evaluate((value) => {
      document.documentElement.dataset.theme = value
    }, theme)
    const toggle = page.locator('.admin-topbar-toggle')
    assert.equal(await toggle.getAttribute('aria-controls'), 'admin-sidebar')
    if (viewport.width <= 760) {
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
      assert.equal(await page.locator('#admin-sidebar').isVisible(), false)
      await toggle.click()
      assert.equal(await toggle.getAttribute('aria-expanded'), 'true')
    } else {
      await toggle.click()
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
      assert.equal((await page.locator('#admin-sidebar').boundingBox()).width, 72)
      await toggle.click()
    }
    await page
      .getByRole('navigation', { name: 'Admin navigation' })
      .getByRole('button', { name: 'News', exact: true })
      .click()
    if (viewport.width <= 760) {
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
      assert.equal(await toggle.evaluate((element) => element === document.activeElement), true)
    }
    await page.getByText('Test news page 1').waitFor()
    slowSecondPage = true
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.getByRole('button', { name: 'Previous', exact: true }).click()
    await page.getByText('Test news page 1').waitFor()
    await page.waitForTimeout(800)
    assert.equal(await page.getByText('Test news page 2').count(), 0)
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.getByText('Test news page 2').waitFor()
    assert.equal(await page.getByText('Page 2', { exact: true }).count(), 1)
    await page.getByLabel('Search').fill('filtered')
    await page.getByText('Test news page 1').waitFor()
    assert.equal(await page.getByText('Page 1', { exact: true }).count(), 1)
    await page.getByRole('button', { name: 'Hide', exact: true }).click()
    await page.getByText('Unable to update the record. Please try again.').waitFor()
    assert.equal(await page.getByText('PRIVATE TEST ERROR').count(), 0)
    failingList = true
    await page.getByLabel('Search').fill('fail')
    await page.getByRole('button', { name: 'Retry loading records' }).waitFor()
    assert.equal(await page.getByText('No records are available.').count(), 0)
    failingList = false
    await page.getByRole('button', { name: 'Retry loading records' }).click()
    await page.getByText('Test news page 1').waitFor()
    assert.deepEqual(errors, [])
    console.log(`PASS workspace pagination and errors ${viewport.width} ${theme}`)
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
