// Tests for platform admin MFA status endpoint - Core security tests
import assert from 'node:assert/strict'
import test, { mock } from 'node:test'
import { createApp } from '../src/app.js'
import { UserModel } from '../src/models/userRoleModel.js'
import { makeUser, mockStore, PASSWORD } from './helpers/accounts.js'
import { withServer } from './helpers/http.js'
import { platformAdminPermissions } from '../src/utils/rolePermissions.js'

function supportUserSelect() {
  const findById = UserModel.findById
  mock.method(UserModel, 'findById', (id) => {
    const user = findById(id)
    user.select = () => ({ lean: () => user })
    return user
  })
}

function getStatus(base, token) {
  return fetch(`${base}/api/admin/check-platform-admin-mfa-status`, {
    headers: token ? { 'x-session-token': token } : {},
  })
}

const roles = [
  { name: 'platform-admin', permissions: platformAdminPermissions },
  { name: 'Coach', permissions: ['events.view', 'medals.view'] },
]

const platformAdminUser = makeUser({
  id: 'platform-admin-user',
  _id: 'platform-admin-user',
  email: 'admin@example.com',
  password: PASSWORD,
  role: 'platform-admin',
  isPlatformAdmin: true,
  mfaEnabled: true,
  totpSecret: 'JKL8MNO2PQR3STU4VWX5YZ6ABC7DEF',
})

const regularUser = makeUser({
  id: 'regular-user',
  _id: 'regular-user',
  email: 'user@example.com',
  password: PASSWORD,
  role: 'Coach',
})

test('check-platform-admin-mfa-status returns MFA status without exposing TOTP secret for authorized platform admin', async (t) => {
  t.after(() => mock.restoreAll())

  const storedSecret = platformAdminUser.totpSecret
  const store = mockStore([platformAdminUser, regularUser], roles)
  supportUserSelect()
  await store.signIn(platformAdminUser, 'admin-token')

  await withServer(createApp({}), async (base) => {
    // Request without auth should return 401
    const unauthorizedResponse = await getStatus(base)
    assert.equal(
      unauthorizedResponse.status,
      401,
      'Unauthorized access returns 401',
    )

    // Platform admin with platform.admin.mfa permission - check MFA status is returned WITHOUT toSecret
    const response = await getStatus(base, 'admin-token')

    assert.equal(response.status, 200, 'Authorized platform admin gets 200')
    const data = await response.json()
    assert.deepEqual(
      Object.keys(data),
      ['isPlatformAdmin', 'mfaEnabled'],
      'Response contains only safe MFA fields (no toSecret)',
    )
    assert.equal(data.isPlatformAdmin, true, 'isPlatformAdmin is true')
    assert.equal(data.mfaEnabled, true, 'mfaEnabled is true')
    assert.strictEqual(
      data.totpSecret,
      undefined,
      'toSecret field is NOT present in response',
    )

    assert.equal(
      platformAdminUser.totpSecret,
      storedSecret,
      'The stored TOTP secret is unchanged.',
    )
  })
})

test('check-platform-admin-mfa-status returns 403 for users without platform.admin.mfa permission', async (t) => {
  t.after(() => mock.restoreAll())

  const storedSecret = regularUser.totpSecret
  const store = mockStore(
    [regularUser],
    roles.filter((r) => r.name !== 'platform-admin'),
  )
  supportUserSelect()
  await store.signIn(regularUser, 'regular-token')

  await withServer(createApp({}), async (base) => {
    // Regular user without platform admin privileges should get 403
    const response = await getStatus(base, 'regular-token')

    assert.equal(response.status, 403, 'Unauthorized user gets 403 Forbidden')
    const errorData = await response.json()
    assert.equal(
      errorData.error.includes('permission'),
      true,
      'Error message mentions permission denial',
    )
    assert.equal(
      errorData.totpSecret,
      undefined,
      'No secret exposed in error response',
    )

    assert.equal(
      regularUser.totpSecret,
      storedSecret,
      'The stored TOTP secret is unchanged.',
    )
  })
})

test('a non-platform account with a legacy MFA permission is denied', async (t) => {
  t.after(() => mock.restoreAll())
  const account = makeUser({ role: 'legacy-role', isPlatformAdmin: false })
  const store = mockStore(
    [account],
    [{ name: 'legacy-role', permissions: ['platform.admin.mfa'] }],
  )
  supportUserSelect()
  await store.signIn(account, 'legacy-session')

  await withServer(createApp({}), async (base) => {
    const response = await getStatus(base, 'legacy-session')
    assert.equal(response.status, 403)
    const body = await response.json()
    assert.deepEqual(Object.keys(body), ['error'])
  })
})

test('check-platform-admin-mfa-status returns 403 for platform admin without specific platform.admin.mfa permission', async (t) => {
  t.after(() => mock.restoreAll())

  const storedSecret = 'SECRET1234567890ABCDEF'
  const customAdminUser = makeUser({
    id: 'custom-platform-admin-user',
    _id: 'custom-platform-admin-user',
    email: 'customadmin@example.com',
    password: PASSWORD,
    role: 'platform-admin-custom',
    isPlatformAdmin: true,
    mfaEnabled: true,
    totpSecret: storedSecret,
  })

  const customRole = {
    name: 'platform-admin-custom',
    permissions: ['users.manage', 'roles.manage'], // No platform.admin.mfa permission
  }

  const store = mockStore([customAdminUser], [customRole])
  supportUserSelect()
  await store.signIn(customAdminUser, 'custom-admin-token')

  await withServer(createApp({}), async (base) => {
    // Platform admin without platform.admin.mfa permission should get 403
    const response = await getStatus(base, 'custom-admin-token')

    assert.equal(
      response.status,
      403,
      'Platform admin without platform.admin.mfa permission gets 403',
    )
    const errorData = await response.json()
    assert.equal(
      errorData.error.includes('permission'),
      true,
      'Error message mentions permission denial',
    )
    assert.equal(
      errorData.totpSecret,
      undefined,
      'No secret exposed in error response',
    )

    assert.equal(
      customAdminUser.totpSecret,
      storedSecret,
      'The stored TOTP secret is unchanged.',
    )
  })
})
