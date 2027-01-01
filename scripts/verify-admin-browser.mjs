import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import {
  associationAdminPermissions,
  delegatedRolePermissions,
  platformAdminPermissions,
} from '../server/src/utils/rolePermissions.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const client = join(root, 'client')
const viteCli = join(client, 'node_modules/vite/bin/vite.js')
const require = createRequire(import.meta.url)
const { chromium } = require('../client/node_modules/playwright')
const url = 'http://127.0.0.1:4175/admin/'
const profiles = [
  {
    name: 'platform-admin',
    permissions: platformAdminPermissions,
    visible: [
      'Disciplines',
      'Training',
      'News',
      'Events',
      'Photographs',
      'Contact & Map',
      'Enquiry Types',
      'Enquiries',
      'Users & Roles',
      'Roles',
      'Audit Logs',
      'Navbar Labels',
      'Footer',
    ],
  },
  {
    name: 'association-admin',
    permissions: associationAdminPermissions,
    visible: ['News', 'Events', 'Photographs', 'Enquiries'],
    hidden: ['Users & Roles', 'Roles', 'Website Settings'],
  },
  {
    name: 'Media Volunteer',
    permissions: delegatedRolePermissions['Media Volunteer'],
    visible: ['Albums', 'Sub-albums', 'Photographs', 'Videos'],
    hidden: ['News', 'Events', 'Enquiries', 'Users & Roles'],
  },
  {
    name: 'Coach',
    permissions: delegatedRolePermissions.Coach,
    visible: ['Events', 'Achievements & Medals'],
    hidden: ['News', 'Photographs', 'Users & Roles'],
  },
  {
    name: 'Office Helper',
    permissions: delegatedRolePermissions['Office Helper'],
    visible: ['News', 'FAQs', 'Enquiries'],
    hidden: ['Events', 'Photographs', 'Users & Roles'],
  },
]

await run(process.execPath, [viteCli, 'build'], {
  cwd: client,
  env: { ...process.env, VITE_USE_API: 'false', VITE_DEMO_DATA: 'false' },
})

const preview = spawn(
  process.execPath,
  [viteCli, 'preview', '--host', '127.0.0.1', '--port', '4175', '--strictPort'],
  { cwd: client, stdio: 'ignore', windowsHide: true },
)
let browser
try {
  await waitForPreview(preview)
  browser = await chromium.launch({ headless: true })
  for (const profile of profiles) await verifyProfile(profile)
  await verifyMfaStatusResponses()
  await verifyPlatformUserControls()
  await verifyLogoutFailure()
  await verifySessionFailure()
} finally {
  await browser?.close()
  preview.kill()
}

async function verifyLogoutFailure() {
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 } })
  await mockAccount(page, profiles[0])
  await mockData(page)
  await page.route('**/api/auth/logout', (route) =>
    route.fulfill({ status: 503, json: { error: 'Unavailable' } }),
  )
  await page.goto(url)
  await page.getByRole('button', { name: 'Log out' }).click()
  await page.getByText('Unable to sign out. Please try again.').waitFor()
  assert.equal(await page.getByRole('button', { name: 'Log out' }).count(), 1)
  assert.equal(await page.getByText('Signed out successfully.').count(), 0)
  await page.close()
  console.log('PASS failed logout remains signed in and reports an error')
}

async function verifySessionFailure() {
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 } })
  let unavailable = true
  await mockData(page)
  await page.route('**/api/auth/me', (route) =>
    unavailable
      ? route.fulfill({ status: 503, json: { error: 'Unavailable' } })
      : route.fulfill({
          json: {
            email: 'admin@example.test',
            role: profiles[0].name,
            permissions: profiles[0].permissions,
          },
        }),
  )
  await page.goto(url)
  await page
    .getByText('Unable to verify your session. Please try again.')
    .waitFor()
  unavailable = false
  await page.getByRole('button', { name: 'Retry' }).click()
  await page.getByRole('button', { name: 'Log out' }).waitFor()
  await page.close()
  console.log('PASS session verification error and retry')
}

async function verifyProfile(profile) {
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 } })
  page.setDefaultTimeout(5000)
  page.setDefaultNavigationTimeout(15000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  let mfaStatusCalls = 0
  if (profile.permissions.includes('platform.admin.mfa')) {
    await page.route(
      '**/api/admin/check-platform-admin-mfa-status',
      (route) => {
        mfaStatusCalls += 1
        return route.fulfill({
          json: { isPlatformAdmin: true, mfaEnabled: true },
        })
      },
    )
  }
  const mutations = await mockAccount(page, profile)
  page.on('dialog', (dialog) => dialog.accept())
  await page.goto(url, { waitUntil: 'networkidle' })
  const mfaButton = page.getByRole('button', { name: 'Check MFA status' })
  if (profile.permissions.includes('platform.admin.mfa')) {
    assert.equal(
      await mfaButton.count(),
      1,
      `${profile.name}: MFA status control`,
    )
    await mfaButton.click()
    await page
      .getByText('Platform Admin MFA: Enabled', { exact: true })
      .waitFor()
    assert.equal(mfaStatusCalls, 1, `${profile.name}: MFA status request`)
    await page.setViewportSize({ width: 390, height: 844 })
    const mobileDimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }))
    assert.ok(
      mobileDimensions.content <= mobileDimensions.viewport + 1,
      `${profile.name}: MFA status overflows on mobile`,
    )
    await page.setViewportSize({ width: 1365, height: 900 })
  } else {
    assert.equal(
      await mfaButton.count(),
      0,
      `${profile.name}: MFA status hidden`,
    )
  }
  const nav = page.getByRole('navigation', { name: 'Admin navigation' })
  for (const label of profile.visible)
    assert.equal(
      await nav.getByRole('button', { name: label, exact: true }).count(),
      1,
      `${profile.name}: ${label} visible`,
    )
  for (const label of profile.hidden || [])
    assert.equal(
      await nav.getByRole('button', { name: label, exact: true }).count(),
      0,
      `${profile.name}: ${label} hidden`,
    )
  if (profile.name === 'platform-admin') {
    await page.getByRole('link', { name: 'Manage Roles' }).click()
    await page.getByRole('heading', { name: 'Roles' }).waitFor()
  }

  const sample =
    profile.name === 'Media Volunteer'
      ? {
          section: 'Photographs',
          expected: { Edit: 1, Hide: 1, Delete: 0, add: 1 },
        }
      : profile.name === 'Coach'
        ? {
            section: 'Events',
            expected: { Edit: 1, Hide: 0, Delete: 0, add: 1 },
          }
        : profile.name === 'Office Helper'
          ? {
              section: 'News',
              expected: { Edit: 1, Hide: 0, Delete: 0, add: 1 },
            }
          : profile.name === 'association-admin'
            ? {
                section: 'News',
                expected: { Edit: 1, Hide: 1, Delete: 1, add: 1 },
              }
            : null
  if (sample) {
    await nav.getByRole('button', { name: sample.section }).click()
    await page.locator('tbody tr').first().waitFor()
    const row = page.locator('tbody tr').first()
    for (const label of ['Edit', 'Hide', 'Delete'])
      assert.equal(
        await row.getByRole('button', { name: label }).count(),
        sample.expected[label],
        `${profile.name}: ${label} control`,
      )
    assert.equal(
      await page.getByRole('button', { name: `Add ${sample.section}` }).count(),
      sample.expected.add,
    )
    if (profile.name === 'association-admin') {
      await row.getByRole('button', { name: 'Edit' }).click()
      await page
        .getByRole('textbox', { name: /^headline/ })
        .fill('Edited headline')
      await page.getByRole('button', { name: 'Save', exact: true }).click()
      const hideResponse = page.waitForResponse(
        (response) =>
          response.request().method() === 'PATCH' &&
          response.url().endsWith('/news-1/visibility'),
      )
      await row.getByRole('button', { name: 'Hide' }).click()
      await hideResponse
      const deleteResponse = page.waitForResponse(
        (response) =>
          response.request().method() === 'DELETE' &&
          response.url().endsWith('/news-1'),
      )
      await row.getByRole('button', { name: 'Delete' }).click()
      await deleteResponse
      assert.deepEqual(
        mutations.map(({ method, path }) => [method, path]),
        [
          ['PATCH', '/api/admin/content/news/news-1'],
          ['PATCH', '/api/admin/content/news/news-1/visibility'],
          ['DELETE', '/api/admin/content/news/news-1'],
        ],
      )
    } else if (profile.name === 'Media Volunteer') {
      await row.getByRole('button', { name: 'Edit' }).click()
      await page.getByRole('textbox', { name: /^caption/ }).fill('Edited photo')
      await page.getByRole('button', { name: 'Save', exact: true }).click()
      await row.getByRole('button', { name: 'Hide' }).click()
      assert.deepEqual(
        mutations.map(({ method, path }) => [method, path]),
        [
          ['PATCH', '/api/admin/content/photos/photo-1'],
          ['PATCH', '/api/admin/content/photos/photo-1/visibility'],
        ],
      )
    } else if (profile.name === 'Coach') {
      await page.getByRole('button', { name: 'Add Events' }).click()
      await page.getByRole('textbox', { name: /^title/ }).fill('Test event')
      await page
        .getByRole('textbox', { name: /^short description/ })
        .fill('Test description')
      await page
        .getByRole('textbox', { name: /^start date/ })
        .fill('2026-12-27')
      await page.getByRole('textbox', { name: /^venue/ }).fill('Test venue')
      await page.getByRole('button', { name: 'Save', exact: true }).click()
      assert.equal(mutations[0].method, 'POST')
      assert.equal(mutations[0].path, '/api/admin/content/events')
      assert.equal(mutations[0].body.title, 'Test event')
    }
  }
  assert.deepEqual(errors, [], `${profile.name}: browser errors`)
  await page.close()
  process.stdout.write(`PASS admin UI ${profile.name}\n`)
}

async function verifyMfaStatusResponses() {
  const cases = [
    {
      status: { isPlatformAdmin: true, mfaEnabled: true },
      expected: 'Enabled',
    },
    {
      status: { isPlatformAdmin: true, mfaEnabled: false },
      expected: 'Disabled',
    },
    { status: { isPlatformAdmin: false, mfaEnabled: true }, expected: null },
    { status: { mfaEnabled: true }, expected: null, invalid: true },
    { status: { isPlatformAdmin: true }, expected: null, invalid: true },
  ]
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1365, height: 900 },
  ]) {
    for (const theme of ['light', 'dark']) {
      for (const scenario of cases) {
        const page = await browser.newPage({ viewport })
        await page.addInitScript(
          (value) => localStorage.setItem('theme', value),
          theme,
        )
        await mockAccount(page, profiles[0])
        await page.route(
          '**/api/admin/check-platform-admin-mfa-status',
          (route) => route.fulfill({ json: scenario.status }),
        )
        await page.goto(url, { waitUntil: 'networkidle' })
        await page.evaluate((value) => {
          document.documentElement.dataset.theme = value
        }, theme)
        await page.getByRole('button', { name: 'Check MFA status' }).click()
        if (scenario.expected) {
          await page
            .getByText(`Platform Admin MFA: ${scenario.expected}`, {
              exact: true,
            })
            .waitFor()
        } else {
          await page
            .getByText(
              scenario.invalid
                ? 'MFA status is currently unavailable.'
                : 'Platform Admin status could not be confirmed.',
              { exact: true },
            )
            .waitFor()
          assert.equal(await page.getByText(/^Platform Admin MFA:/).count(), 0)
        }
        await page.close()
      }
    }
  }
  process.stdout.write(
    'PASS MFA status responses at mobile and desktop with light and dark theme attributes\n',
  )
}

async function verifyPlatformUserControls() {
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 } })
  const profile = profiles[0]
  let invitation
  await mockAccount(page, profile)
  await mockData(page)
  await page.route('**/api/auth/users*', (route) => {
    if (route.request().method() === 'POST') {
      invitation = route.request().postDataJSON()
      return route.fulfill({ status: 201, json: { id: 'new-user' } })
    }
    return route.fulfill({
      json: {
        page: 1,
        pageSize: 20,
        total: 2,
        items: [
          {
            id: 'self',
            email: 'platform@example.test',
            fullName: 'Platform User',
            role: 'platform-admin',
            roles: ['platform-admin'],
            enabled: true,
            isPlatformAdmin: true,
          },
          {
            id: 'member',
            email: 'member@example.test',
            fullName: 'Association Member',
            role: 'association-admin',
            roles: ['association-admin'],
            enabled: true,
            isPlatformAdmin: false,
          },
        ],
      },
    })
  })
  await page.route('**/api/auth/roles*', (route) =>
    route.fulfill({
      json: {
        page: 1,
        pageSize: 20,
        total: 2,
        items: [
          {
            id: 'reserved',
            name: 'platform-admin',
            permissions: platformAdminPermissions,
          },
          {
            id: 'association',
            name: 'association-admin',
            permissions: associationAdminPermissions,
          },
        ],
      },
    }),
  )
  await page.goto(url, { waitUntil: 'networkidle' })
  const nav = page.getByRole('navigation', { name: 'Admin navigation' })
  await nav.getByRole('button', { name: 'Users & Roles' }).click()
  const selfRow = page
    .getByRole('row')
    .filter({ hasText: 'platform@example.test' })
  const memberRow = page
    .getByRole('row')
    .filter({ hasText: 'member@example.test' })
  assert.match(await selfRow.innerText(), /Protected account/)
  assert.equal(
    await memberRow.getByRole('button', { name: 'Edit', exact: true }).count(),
    1,
  )
  assert.equal(
    await memberRow
      .getByRole('button', { name: 'Delete', exact: true })
      .count(),
    1,
  )
  assert.equal(await page.getByRole('button', { name: 'Add user' }).count(), 1)
  await page.getByRole('button', { name: 'Add user' }).click()
  await page.getByLabel('Full name').fill('New Association Admin')
  await page.getByLabel('Email address').fill('new-admin@example.test')
  await page
    .getByRole('checkbox', { name: 'Email an account setup link' })
    .check()
  await page.getByRole('checkbox', { name: 'association-admin' }).check()
  await page.getByRole('button', { name: 'Review & save' }).click()
  await page
    .getByRole('dialog')
    .filter({ hasText: 'Confirm save user' })
    .getByRole('button', { name: 'Save' })
    .click()
  assert.equal(invitation.fullName, 'New Association Admin')
  assert.equal(invitation.sendSetupEmail, true)
  assert.equal(Object.hasOwn(invitation, 'password'), false)
  await page.close()
  process.stdout.write(
    'PASS admin UI protected accounts and setup invitation\n',
  )
}

async function mockAccount(page, profile) {
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({
      json: {
        email: `${profile.name}@example.test`,
        fullName: profile.name,
        role: profile.name,
        roles: [profile.name],
        permissions: profile.permissions,
      },
    }),
  )
  return mockData(page)
}

async function mockData(page) {
  const mutations = []
  await page.route('**/api/admin/content/**', (route) => {
    const path = new URL(route.request().url()).pathname
    const method = route.request().method()
    if (method !== 'GET') {
      mutations.push({
        method,
        path,
        body: route.request().postDataJSON(),
      })
      return route.fulfill({
        status: method === 'POST' ? 201 : 200,
        json: { id: path.split('/').at(-1), ...route.request().postDataJSON() },
      })
    }
    const key = path.split('/').at(-1)
    const item =
      key === 'news'
        ? {
            id: 'news-1',
            headline: 'Sample news',
            shortDescription: 'Short summary',
            fullContent: 'Full story',
            coverImage: 'https://images.example.test/news.webp',
            publicationDate: '2026-12-27',
            category: 'Training',
            visible: true,
            displayOrder: 1,
          }
        : key === 'events'
          ? {
              id: 'event-1',
              title: 'Sample event',
              visible: true,
              displayOrder: 1,
            }
          : key === 'photos'
            ? {
                id: 'photo-1',
                caption: 'Sample photo',
                visible: true,
                displayOrder: 1,
                subAlbumId: 'subalbum-1',
                image: 'https://images.example.test/photo.webp',
              }
            : key === 'subalbums'
              ? { id: 'subalbum-1', title: 'Test album' }
              : null
    route.fulfill({
      json: {
        items: item ? [item] : [],
        page: 1,
        pageSize: 20,
        total: item ? 1 : 0,
      },
    })
  })
  await page.route('**/api/auth/messages*', (route) =>
    route.fulfill({ json: { items: [], page: 1, pageSize: 20, total: 0 } }),
  )
  return mutations
}

async function waitForPreview(server) {
  const deadline = Date.now() + 15000
  while (Date.now() < deadline) {
    if (server.exitCode !== null)
      throw new Error(`Vite preview exited with ${server.exitCode}.`)
    try {
      if ((await fetch(url)).ok) return
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 150))
    }
  }
  throw new Error('Admin preview did not start in time.')
}

function run(command, args, options) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      ...options,
      stdio: 'inherit',
      windowsHide: true,
    })
    child.once('error', reject)
    child.once('exit', (code) =>
      code === 0
        ? resolve()
        : reject(new Error(`Command failed with exit code ${code}.`)),
    )
  })
}
