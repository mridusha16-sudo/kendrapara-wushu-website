// Role permission enforcement against a real test database. Every record it
// uses is created for this run; see helpers/roleFixtures.js.
import assert from 'node:assert/strict'
import test from 'node:test'
import mongoose from 'mongoose'
import { createApp } from '../src/app.js'
import { UserModel } from '../src/models/userRoleModel.js'
import { generateTotpCode } from '../src/utils/crypto.js'
import { withServer, postJson } from './helpers/http.js'
import {
  connectTestDatabase,
  withRoleFixtures,
} from './helpers/roleFixtures.js'
import { resolveTestDatabase } from './helpers/testDatabase.js'

const { uri: TEST_DB_URI, skip } = resolveTestDatabase()
process.env.MFA_ENCRYPTION_KEY = 'test-only-mfa-encryption-key-0000000000'

const grant = (sections, actions) =>
  sections.flatMap((section) => actions.map((a) => `${section}.${a}`))

const association = [
  'navbar.view',
  ...grant(
    [
      'sponsors',
      'dojos',
      'events',
      'teachers',
      'news',
      'announcements',
      'updates',
      'medals',
      'testimonials',
      'albums',
      'subalbums',
      'photos',
      'videos',
      'faqs',
      'enquirytypes',
    ],
    ['view', 'create', 'edit', 'hide', 'delete'],
  ),
  ...grant(
    [
      'hero',
      'about',
      'disciplines',
      'training',
      'contact',
      'footer',
      'privacy',
      'terms',
    ],
    ['view', 'edit'],
  ),
  'messages.view',
  'messages.delete',
]

const ROLES = {
  'platform-admin': [
    ...association,
    'platform.settings',
    'users.manage',
    'roles.manage',
    'account.manage',
    'audit.view',
  ],
  'association-admin': association,
  'Media Volunteer': grant(
    ['albums', 'subalbums', 'photos', 'videos'],
    ['view', 'create', 'edit', 'hide'],
  ),
  Coach: grant(['events', 'medals'], ['view', 'create', 'edit']),
  'Office Helper': [
    'messages.view',
    ...grant(['news', 'faqs'], ['view', 'create', 'edit']),
  ],
}

// Content reads and the restricted account route used to probe each role.
const paths = {
  news: '/api/admin/content/news?page=1',
  photos: '/api/admin/content/photos?page=1',
  events: '/api/admin/content/events?page=1',
  messages: '/api/auth/messages',
  settings: '/api/admin/content/settings',
  users: '/api/auth/users',
  roles: '/api/auth/roles',
}

async function signIn(base, fixtures, key) {
  const response = await postJson(base, '/api/auth/login', {
    email: fixtures.users[key].email,
    password: fixtures.password,
    totpCode:
      key === 'platform-admin'
        ? generateTotpCode(fixtures.platformSecret)
        : undefined,
  })
  const cookie = response.headers
    .getSetCookie()
    .map((value) => value.split(';')[0])
    .find((value) => value.startsWith('session='))
  return { status: response.status, cookie }
}

async function get(base, path, cookie) {
  const response = await fetch(`${base}${path}`, {
    headers: cookie ? { Cookie: cookie } : {},
  })
  return { status: response.status, body: await response.json() }
}

async function checkRole(base, fixtures, key, count, expected) {
  const session = await signIn(base, fixtures, key)
  assert.equal(session.status, 200)
  const me = await get(base, '/api/auth/me', session.cookie)
  assert.equal(me.status, 200)
  assert.equal(me.body.role, fixtures.roles[key].name)
  assert.equal(me.body.permissions.length, count)
  assert.deepEqual(me.body.permissions.sort(), [...ROLES[key]].sort())
  for (const [name, status] of Object.entries(expected)) {
    const result = await get(base, paths[name], session.cookie)
    assert.equal(result.status, status, `${key}: ${name}`)
  }
  return session.cookie
}

async function runChecks(t, base, fixtures) {
  const cases = [
    ['platform-admin', 99, { users: 200, roles: 200 }],
    [
      'association-admin',
      94,
      { news: 200, users: 403, roles: 403, settings: 403 },
    ],
    ['Media Volunteer', 16, { photos: 200, news: 403, users: 403 }],
    ['Coach', 6, { events: 200, news: 403, users: 403 }],
    ['Office Helper', 7, { messages: 200, news: 200, photos: 403, users: 403 }],
  ]
  for (const [key, count, expected] of cases) {
    await t.test(`${key}: ${count} permissions, enforced`, async () => {
      await checkRole(base, fixtures, key, count, expected)
    })
  }

  await t.test('a disabled account cannot sign in', async () => {
    const { _id } = fixtures.users['Office Helper']
    await UserModel.updateOne({ _id }, { enabled: false })
    const session = await signIn(base, fixtures, 'Office Helper')
    assert.equal(session.status, 401)
  })

  await t.test('session permissions stay consistent', async () => {
    const cookie = await checkRole(base, fixtures, 'association-admin', 94, {})
    for (let request = 0; request < 2; request += 1) {
      const me = await get(base, '/api/auth/me', cookie)
      assert.equal(me.body.permissions.length, 94)
      assert.equal((await get(base, paths.news, cookie)).status, 200)
    }
  })

  await t.test('requests without a session are rejected', async () => {
    for (const path of [paths.news, '/api/auth/me', paths.users]) {
      assert.equal((await get(base, path)).status, 401, path)
    }
  })
}

test('role permissions are enforced', { skip }, async (t) => {
  await connectTestDatabase(TEST_DB_URI)
  try {
    await withRoleFixtures(ROLES, (fixtures) =>
      withServer(createApp({ CLIENT_URL: 'http://localhost:5173' }), (base) =>
        runChecks(t, base, fixtures),
      ),
    )
  } finally {
    await mongoose.disconnect()
  }
})
