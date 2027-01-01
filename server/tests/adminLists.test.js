import assert from 'node:assert/strict'
import test, { mock } from 'node:test'
import { createApp } from '../src/app.js'
import { AuditLogModel } from '../src/models/auditLogModel.js'
import { ContactMessageModel } from '../src/models/contentModels.js'
import { RoleModel, UserModel } from '../src/models/userRoleModel.js'
import { platformAdminPermissions } from '../src/utils/rolePermissions.js'
import { makeUser, mockStore } from './helpers/accounts.js'
import { withServer } from './helpers/http.js'

test('user administration search is escaped and paginated on the server', async (t) => {
  t.after(() => mock.restoreAll())
  const actor = makeUser({
    id: 'admin',
    _id: 'admin',
    email: 'admin@example.test',
    role: 'platform-admin',
    roles: ['platform-admin'],
    isPlatformAdmin: true,
  })
  const store = mockStore(
    [actor],
    [{ name: 'platform-admin', permissions: platformAdminPermissions }],
  )
  await store.signIn(actor, 'admin-session')

  let filter
  let skipped
  let limited
  const query = {
    select() {
      return this
    },
    sort() {
      return this
    },
    skip(value) {
      skipped = value
      return this
    },
    limit(value) {
      limited = value
      return this
    },
    lean: async () => [],
  }
  mock.method(UserModel, 'find', (value) => {
    filter = value
    return query
  })
  mock.method(UserModel, 'countDocuments', async () => 23)

  await withServer(createApp({}), async (base) => {
    const response = await fetch(`${base}/api/auth/users?page=2&q=member.*`, {
      headers: { 'x-session-token': 'admin-session' },
    })
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), {
      items: [],
      page: 2,
      pageSize: 20,
      total: 23,
    })
  })

  assert.equal(skipped, 20)
  assert.equal(limited, 20)
  assert.match(filter.$or[0].fullName.$regex, /member\\\.\\\*/)
  assert.equal(filter.$or[0].fullName.$options, 'i')
})

test('role administration search uses the same bounded server pagination', async (t) => {
  t.after(() => mock.restoreAll())
  const actor = makeUser({
    id: 'admin',
    _id: 'admin',
    email: 'admin@example.test',
    role: 'platform-admin',
    roles: ['platform-admin'],
    isPlatformAdmin: true,
  })
  const store = mockStore([actor])
  await store.signIn(actor, 'admin-session')

  let roleFilter
  let skipped
  let limited
  mock.method(RoleModel, 'find', (filter) => {
    if (filter.name?.$in) {
      return {
        lean: async () => [
          { name: 'platform-admin', permissions: platformAdminPermissions },
        ],
      }
    }
    roleFilter = filter
    return {
      sort() {
        return this
      },
      skip(value) {
        skipped = value
        return this
      },
      limit(value) {
        limited = value
        return this
      },
      lean: async () => [{ _id: 'role-2', name: 'Coach', permissions: [] }],
    }
  })
  mock.method(RoleModel, 'countDocuments', async () => 21)

  await withServer(createApp({}), async (base) => {
    const response = await fetch(`${base}/api/auth/roles?page=2&q=Coach`, {
      headers: { 'x-session-token': 'admin-session' },
    })
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), {
      items: [{ _id: 'role-2', name: 'Coach', permissions: [], id: 'role-2' }],
      page: 2,
      pageSize: 20,
      total: 21,
    })
  })
  assert.equal(roleFilter.name.$regex, 'Coach')
  assert.equal(roleFilter.name.$options, 'i')
  assert.equal(skipped, 20)
  assert.equal(limited, 20)
})

test('messages and audit endpoints support escaped search and filtering', async (t) => {
  t.after(() => mock.restoreAll())
  const actor = makeUser({
    id: 'admin',
    _id: 'admin',
    email: 'admin@example.test',
    role: 'platform-admin',
    roles: ['platform-admin'],
    isPlatformAdmin: true,
  })
  const store = mockStore(
    [actor],
    [{ name: 'platform-admin', permissions: platformAdminPermissions }],
  )
  await store.signIn(actor, 'admin-session')

  let msgFilter
  mock.method(ContactMessageModel, 'find', (value) => {
    msgFilter = value
    return {
      sort() {
        return this
      },
      skip() {
        return this
      },
      limit() {
        return this
      },
      lean: async () => [{ _id: 'm1', contactName: 'Visitor' }],
    }
  })
  mock.method(ContactMessageModel, 'countDocuments', async () => 1)

  let auditFilter
  mock.method(AuditLogModel, 'find', (value) => {
    auditFilter = value
    return {
      sort() {
        return this
      },
      skip() {
        return this
      },
      limit() {
        return this
      },
      lean: async () => [
        { action: 'news.created', actor: 'admin@example.test' },
      ],
    }
  })
  mock.method(AuditLogModel, 'countDocuments', async () => 1)

  await withServer(createApp({}), async (base) => {
    const msgRes = await fetch(
      `${base}/api/auth/messages?topic=Training&q=wushu.*`,
      { headers: { 'x-session-token': 'admin-session' } },
    )
    assert.equal(msgRes.status, 200)
    const msgBody = await msgRes.json()
    assert.equal(msgBody.items[0].id, 'm1')

    const auditRes = await fetch(
      `${base}/api/auth/audit?action=news&q=admin&from=2026-12-01&to=2026-12-31`,
      { headers: { 'x-session-token': 'admin-session' } },
    )
    assert.equal(auditRes.status, 200)
  })

  assert.equal(msgFilter.contactTopic, 'Training')
  assert.match(msgFilter.$or[0].contactName.$regex, /wushu\\\.\\\*/)
  assert.equal(auditFilter.action.$regex, 'news')
  assert.ok(auditFilter.createdAt.$gte instanceof Date)
  assert.ok(auditFilter.createdAt.$lte instanceof Date)
})
