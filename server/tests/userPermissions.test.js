import assert from 'node:assert/strict'
import test, { mock } from 'node:test'
import { createApp } from '../src/app.js'
import { getSession } from '../src/middleware/auth.js'
import { AuditLogModel } from '../src/models/auditLogModel.js'
import { RoleModel, UserModel } from '../src/models/userRoleModel.js'
import { findAccountIssues } from '../src/services/accountAudit.js'
import { makeUser, mockStore, PASSWORD } from './helpers/accounts.js'
import { postJson, withServer } from './helpers/http.js'

const roles = [
  { name: 'Coach', permissions: ['events.view', 'medals.view'] },
  { name: 'Office Helper', permissions: ['events.view', 'news.view'] },
  { name: 'manager', permissions: ['users.manage', 'events.view'] },
  { name: 'platform-admin', permissions: ['users.manage', 'events.view'] },
]

test('effective permissions are the union of assigned roles', async (t) => {
  t.after(() => mock.restoreAll())
  // A stored override from earlier work must be ignored.
  const user = makeUser({
    roles: ['Coach', 'Office Helper'],
    permissions: ['users.manage'],
  })
  const store = mockStore([user], roles)
  await store.signIn(user)
  const session = await getSession('token')
  assert.deepEqual(session.permissions.sort(), [
    'events.view',
    'medals.view',
    'news.view',
  ])
  assert.equal(UserModel.schema.path('permissions'), undefined)
})

test('legacy platform-only grants are removed from non-platform sessions', async (t) => {
  t.after(() => mock.restoreAll())
  const user = makeUser({ role: 'legacy', roles: [] })
  const store = mockStore(
    [user],
    [
      {
        name: 'legacy',
        permissions: ['platform.settings', 'roles.manage', 'events.view'],
      },
    ],
  )
  await store.signIn(user)
  const session = await getSession('token')
  assert.deepEqual(session.permissions, ['events.view'])
  await withServer(createApp({}), async (base) => {
    for (const path of ['/api/admin/content/settings', '/api/auth/roles']) {
      const response = await fetch(`${base}${path}`, {
        headers: { 'x-session-token': 'token' },
      })
      assert.equal(response.status, 403, path)
    }
  })
})

test('user management refuses escalation and overrides', async (t) => {
  t.after(() => mock.restoreAll())
  const admin = makeUser({
    id: 'admin',
    _id: 'admin',
    email: 'admin@example.com',
    role: 'platform-admin',
    isPlatformAdmin: true,
  })
  const manager = makeUser({
    id: 'manager',
    _id: 'manager',
    email: 'manager@example.com',
    role: 'manager',
  })
  const target = makeUser({ id: 'target', _id: 'target' })
  const store = mockStore([admin, manager, target], roles)
  const create = mock.method(UserModel, 'create', async () => ({}))
  await store.signIn(admin, 'admin')
  await store.signIn(manager, 'manager')
  const newUser = {
    fullName: 'New Person',
    email: 'new@example.com',
    password: PASSWORD,
    roles: ['Coach'],
  }
  const cases = [
    // Holding users.manage is not enough without the Platform Admin flag.
    ['manager', 'POST', '/users', newUser, 403],
    ['manager', 'PATCH', '/users/target', { roles: ['manager'] }, 403],
    // The Platform Admin cannot hand out a permission it does not hold.
    ['admin', 'PATCH', '/users/target/roles', { roles: ['Coach'] }, 403],
    ['admin', 'PATCH', '/users/target', { permissions: ['users.manage'] }, 400],
    ['admin', 'POST', '/users', { ...newUser, permissions: [] }, 400],
    ['admin', 'PATCH', '/users/admin', { enabled: false }, 403],
    ['admin', 'PATCH', '/users/target/roles', { roles: ['missing'] }, 400],
  ]
  await withServer(createApp({}), async (base) => {
    for (const [token, method, path, body, status] of cases) {
      const response = await postJson(base, `/api/auth${path}`, body, {
        method,
        headers: { 'x-session-token': token },
      })
      assert.equal(response.status, status, `${token} ${method} ${path}`)
    }
    assert.equal(create.mock.callCount(), 0)
    assert.equal(target.save.mock.callCount(), 0)

    // Disabling an ordinary user works with a single Platform Admin.
    const disabled = await postJson(
      base,
      '/api/auth/users/target/enabled',
      { enabled: false },
      { method: 'PATCH', headers: { 'x-session-token': 'admin' } },
    )
    assert.equal(disabled.status, 200)
    assert.equal(target.enabled, false)
  })
})

test('role creation reports audit storage failure as a server error', async (t) => {
  t.after(() => mock.restoreAll())
  const admin = makeUser({ role: 'platform-admin', isPlatformAdmin: true })
  const store = mockStore(
    [admin],
    [{ name: 'platform-admin', permissions: ['roles.manage', 'events.view'] }],
  )
  await store.signIn(admin)
  mock.method(RoleModel, 'create', async () => ({ id: 'new-role' }))
  AuditLogModel.create.mock.mockImplementation(async () => {
    throw new Error('private audit failure')
  })
  mock.method(console, 'error', () => {})
  await withServer(createApp({}), async (base) => {
    const response = await postJson(
      base,
      '/api/auth/roles',
      { name: 'new-role', permissions: ['events.view'] },
      { headers: { 'x-session-token': 'token' } },
    )
    assert.equal(response.status, 500)
    assert.deepEqual(await response.json(), {
      error: 'Something went wrong. Please try again later.',
    })
  })
})

test('account audit reports inconsistent security flags', () => {
  const issues = findAccountIssues({
    role: 'platform-admin',
    isPlatformAdmin: false,
    mfaEnabled: false,
    hasPermissionOverride: true,
  })
  assert.equal(issues.length, 3)
  assert.deepEqual(
    findAccountIssues({
      role: 'platform-admin',
      isPlatformAdmin: true,
      mfaEnabled: true,
      hasTotpSecret: true,
    }),
    [],
  )
})
