// Route-level security tests. Models are mocked, so no database is used.
import assert from 'node:assert/strict'
import test, { mock } from 'node:test'
import { createApp } from '../src/app.js'
import { getSession } from '../src/middleware/auth.js'
import { AuditLogModel } from '../src/models/auditLogModel.js'
import {
  PasswordResetTokenModel,
  RoleModel,
  SessionModel,
  UserModel,
} from '../src/models/userRoleModel.js'
import { getLoginDecision, requiresMfa } from '../src/utils/authPolicy.js'
import { hashToken } from '../src/utils/crypto.js'
import { platformAdminPermissions } from '../src/utils/rolePermissions.js'
import { withServer, postJson } from './helpers/http.js'
import { resolveTestDatabase } from './helpers/testDatabase.js'

const user = (values) => ({
  id: 'u1',
  _id: 'u1',
  email: 'person@example.com',
  enabled: true,
  role: 'Coach',
  roles: [],
  isPlatformAdmin: false,
  mfaEnabled: false,
  ...values,
})

function mockSession(account, permissions = []) {
  mock.method(AuditLogModel, 'create', async (entry) => entry)
  mock.method(SessionModel, 'findOne', async () => ({
    _id: 's1',
    userId: account.id,
    lastActive: new Date(),
    save: async () => {},
  }))
  mock.method(SessionModel, 'deleteOne', async () => {})
  mock.method(RoleModel, 'find', () => ({
    lean: async () => [{ permissions }],
  }))
}

test('reset requests create no token and log nothing without a sender', async (t) => {
  t.after(() => mock.restoreAll())
  const create = mock.method(PasswordResetTokenModel, 'create', async () => {})
  mock.method(UserModel, 'findOne', async () => user())
  const log = mock.method(console, 'log', () => {})
  const app = createApp({})
  assert.equal(app.locals.sendPasswordResetEmail, undefined)
  await withServer(app, async (base) => {
    const body = { email: 'person@example.com' }
    const response = await postJson(base, '/api/auth/request-reset', body)
    assert.deepEqual(await response.json(), { ok: true })
  })
  assert.equal(create.mock.callCount(), 0)
  assert.equal(log.mock.callCount(), 0)
})

test('session storage errors return a safe service error, not a login failure', async (t) => {
  t.after(() => mock.restoreAll())
  mock.method(SessionModel, 'findOne', async () => {
    throw new Error('private database detail')
  })
  const logged = mock.method(console, 'error', () => {})
  await withServer(createApp({}), async (base) => {
    const response = await fetch(`${base}/api/auth/me`, {
      headers: { 'x-session-token': 'session-token' },
    })
    assert.equal(response.status, 503)
    assert.deepEqual(await response.json(), {
      error: 'Unable to verify your session. Please try again later.',
    })
  })
  assert.equal(logged.mock.callCount(), 1)
  assert.doesNotMatch(
    JSON.stringify(logged.mock.calls[0].arguments),
    /private database detail/,
  )
})

test('user invitations fail closed when account setup email is not configured', async (t) => {
  t.after(() => mock.restoreAll())
  const operator = user({
    role: 'platform-admin',
    roles: ['platform-admin'],
    isPlatformAdmin: true,
    mfaEnabled: true,
  })
  mockSession(operator, ['users.manage', 'dojos.view'])
  mock.method(UserModel, 'findById', async () => operator)
  const create = mock.method(UserModel, 'create', async () => user())
  const app = createApp({})
  await withServer(app, async (base) => {
    const response = await postJson(
      base,
      '/api/auth/users',
      {
        fullName: 'New coach',
        email: 'new-coach@example.org',
        roles: ['Coach'],
        sendSetupEmail: true,
      },
      { headers: { 'x-session-token': 'session-token' } },
    )
    assert.equal(response.status, 503)
    assert.match((await response.json()).error, /email is not configured/i)
  })
  assert.equal(create.mock.callCount(), 0)
})

test('user invitation stores only a token hash and sends the raw setup token', async (t) => {
  t.after(() => mock.restoreAll())
  const operator = user({
    role: 'platform-admin',
    roles: ['platform-admin'],
    isPlatformAdmin: true,
    mfaEnabled: true,
  })
  const created = user({
    id: 'new-user',
    _id: 'new-user',
    email: 'new-coach@example.org',
    role: 'Coach',
    roles: ['Coach'],
  })
  mockSession(operator, ['users.manage', 'dojos.view'])
  mock.method(UserModel, 'findById', async () => operator)
  mock.method(UserModel, 'findOne', async () => null)
  mock.method(UserModel, 'create', async () => created)
  const createToken = mock.method(
    PasswordResetTokenModel,
    'create',
    async () => {},
  )
  let sent
  const app = createApp(
    {},
    {
      emailAdapter: {
        sendAccountSetupEmail: async (message) => {
          sent = message
        },
      },
    },
  )
  await withServer(app, async (base) => {
    const response = await postJson(
      base,
      '/api/auth/users',
      {
        fullName: 'New coach',
        email: created.email,
        roles: ['Coach'],
        sendSetupEmail: true,
      },
      { headers: { 'x-session-token': 'session-token' } },
    )
    assert.equal(response.status, 201)
  })
  const savedToken = createToken.mock.calls[0].arguments[0]
  assert.equal(savedToken.purpose, 'account-setup')
  assert.equal(savedToken.tokenHash, hashToken(sent.token))
  assert.equal(savedToken.userId, created.id)
})

test('a failed delivery removes the token and never logs it', async (t) => {
  t.after(() => mock.restoreAll())
  mock.method(UserModel, 'findOne', async () => user())
  mock.method(PasswordResetTokenModel, 'create', async () => {})
  const remove = mock.method(
    PasswordResetTokenModel,
    'deleteOne',
    async () => {},
  )
  const logs = [
    mock.method(console, 'log', () => {}),
    mock.method(console, 'error', () => {}),
  ]
  let sentToken
  const app = createApp({})
  app.locals.sendPasswordResetEmail = async ({ token }) => {
    sentToken = token
    throw new Error(`provider rejected https://example.com/reset?t=${token}`)
  }
  await withServer(app, async (base) => {
    const body = { email: 'person@example.com' }
    await postJson(base, '/api/auth/request-reset', body)
  })
  assert.ok(sentToken)
  assert.equal(remove.mock.callCount(), 1)
  const written = logs.flatMap((log) => log.mock.calls.map((c) => c.arguments))
  assert.ok(!String(written).includes(sentToken))
})

test('an account is removed when its setup token cannot be stored', async (t) => {
  t.after(() => mock.restoreAll())
  const operator = user({
    role: 'platform-admin',
    roles: ['platform-admin'],
    isPlatformAdmin: true,
    mfaEnabled: true,
  })
  const created = user({
    id: 'new-user',
    _id: 'new-user',
    email: 'new-coach@example.org',
  })
  mockSession(operator, ['users.manage', 'events.view'])
  mock.method(UserModel, 'findById', async () => operator)
  mock.method(UserModel, 'findOne', async () => null)
  mock.method(UserModel, 'create', async () => created)
  mock.method(PasswordResetTokenModel, 'create', async () => {
    throw new Error('test storage failure')
  })
  mock.method(PasswordResetTokenModel, 'deleteOne', async () => {})
  const removeUser = mock.method(UserModel, 'deleteOne', async () => {})
  const sendAccountSetupEmail = mock.fn(async () => {})

  await withServer(
    createApp({}, { emailAdapter: { sendAccountSetupEmail } }),
    async (base) => {
      const response = await postJson(
        base,
        '/api/auth/users',
        {
          fullName: 'New coach',
          email: created.email,
          roles: ['Coach'],
          sendSetupEmail: true,
        },
        { headers: { 'x-session-token': 'session-token' } },
      )
      assert.equal(response.status, 503)
    },
  )
  assert.equal(removeUser.mock.callCount(), 1)
  assert.equal(sendAccountSetupEmail.mock.callCount(), 0)
})

test('accounts holding the platform-admin role must use MFA', () => {
  for (const values of [
    { isPlatformAdmin: true },
    { role: 'platform-admin' },
    { roles: ['Coach', 'Platform-Admin'] },
  ]) {
    const account = user(values)
    assert.equal(requiresMfa(account), true)
    assert.equal(
      getLoginDecision({ user: account, passwordValid: true }),
      'mfa-setup-required',
    )
  }
  assert.equal(requiresMfa(user()), false)
})

test('a platform-admin session without MFA is rejected', async (t) => {
  t.after(() => mock.restoreAll())
  const account = user({ role: 'platform-admin' })
  mockSession(account)
  mock.method(UserModel, 'findById', async () => account)
  assert.equal(await getSession('token'), null)
})

test('the platform-admin role cannot be assigned or recreated', async (t) => {
  t.after(() => mock.restoreAll())
  const actor = user({
    id: 'actor',
    isPlatformAdmin: true,
    mfaEnabled: true,
  })
  const target = user({ id: 'target', save: mock.fn(async () => {}) })
  mockSession(actor, platformAdminPermissions)
  mock.method(UserModel, 'findById', async (id) =>
    id === 'target' ? target : actor,
  )
  const createUser = mock.method(UserModel, 'create', async () => {})
  const createRole = mock.method(RoleModel, 'create', async () => {})
  const role = { name: 'Coach', save: mock.fn() }
  mock.method(RoleModel, 'findById', async () => role)

  const platform = { role: 'platform-admin' }
  const newUser = {
    ...platform,
    fullName: 'New Person',
    email: 'new@example.com',
    password: 'CorrectPassphrase2026!',
  }
  const cases = [
    ['POST', '/api/auth/users', newUser, 400],
    ['PATCH', '/api/auth/users/target', platform, 400],
    ['PATCH', '/api/auth/users/target/roles', platform, 400],
    ['POST', '/api/auth/roles', { name: 'Platform-Admin' }, 403],
    ['PUT', '/api/auth/roles/r1', { name: 'platform-admin' }, 403],
    [
      'POST',
      '/api/auth/roles',
      { name: 'User Manager', permissions: ['users.manage'] },
      403,
    ],
    [
      'PUT',
      '/api/auth/roles/r1',
      { name: 'Coach', permissions: ['platform.settings'] },
      403,
    ],
    [
      'POST',
      '/api/auth/roles',
      { name: 'Custom role', permissions: ['platform.admin.mfa'] },
      403,
    ],
    [
      'PUT',
      '/api/auth/roles/r1',
      { name: 'Coach', permissions: ['platform.admin.mfa'] },
      403,
    ],
  ]
  await withServer(createApp({}), async (base) => {
    for (const [method, path, body, status] of cases) {
      const response = await postJson(base, path, body, {
        method,
        headers: { 'x-session-token': 'token' },
      })
      assert.equal(response.status, status, `${method} ${path}`)
    }
  })
  for (const call of [createUser, createRole, target.save, role.save]) {
    assert.equal((call.mock || call).callCount(), 0)
  }
})

test('destructive tests are refused outside a dedicated local database', () => {
  const good = 'mongodb://127.0.0.1:27017/kendrapara_test'
  assert.equal(resolveTestDatabase({ MONGODB_TEST_URI: good }).uri, good)
  assert.ok(resolveTestDatabase({ MONGODB_URI: good }).skip)
  for (const environment of [
    { MONGODB_TEST_URI: good, MONGODB_URI: good },
    { MONGODB_TEST_URI: good, NODE_ENV: 'production' },
    { MONGODB_TEST_URI: 'mongodb://db.example.com/kendrapara_test' },
    { MONGODB_TEST_URI: 'mongodb+srv://cluster.example.com/kendrapara_test' },
    { MONGODB_TEST_URI: 'mongodb://localhost/kendrapara' },
    { MONGODB_TEST_URI: 'mongodb://localhost/' },
    { MONGODB_TEST_URI: 'mongodb://a.example,localhost/kendrapara_test' },
  ]) {
    assert.throws(() => resolveTestDatabase(environment), /Refusing/)
  }
})
