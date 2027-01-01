import assert from 'node:assert/strict'
import test, { mock } from 'node:test'
import { createApp } from '../src/app.js'
import {
  hasPermission,
  requirePermission,
} from '../src/middleware/permissions.js'
import {
  AlbumModel,
  ContactMessageModel,
  EventModel,
  NewsModel,
  SubAlbumModel,
} from '../src/models/contentModels.js'
import { collections, singletons } from '../src/routes/contentAdminHelpers.js'
import {
  associationAdminPermissions,
  delegatedRolePermissions,
  platformAdminPermissions,
} from '../src/utils/rolePermissions.js'
import { makeUser, mockStore } from './helpers/accounts.js'
import { postJson, withServer } from './helpers/http.js'

const profiles = {
  'platform-admin': platformAdminPermissions,
  'association-admin': associationAdminPermissions,
  ...delegatedRolePermissions,
}

test('the five approved role profiles expose only their assigned modules', () => {
  assert.equal(Object.keys(profiles).length, 5)
  const cases = [
    ['platform-admin', 'users.manage', true],
    ['association-admin', 'news.edit', true],
    ['association-admin', 'users.manage', false],
    ['Media Volunteer', 'photos.hide', true],
    ['Media Volunteer', 'photos.delete', false],
    ['Coach', 'events.edit', true],
    ['Coach', 'sponsors.view', false],
    ['Office Helper', 'messages.view', true],
    ['Office Helper', 'messages.delete', false],
  ]
  for (const [role, permission, allowed] of cases) {
    assert.equal(
      hasPermission(profiles[role], permission),
      allowed,
      `${role}: ${permission}`,
    )
  }
})

test('permission middleware denies direct requests and allows exact grants', () => {
  let status
  let payload
  let continued = false
  const response = {
    status(value) {
      status = value
      return this
    },
    json(value) {
      payload = value
    },
  }
  requirePermission('photos.delete')(
    { auth: { permissions: profiles['Media Volunteer'] } },
    response,
    () => {
      continued = true
    },
  )
  assert.equal(status, 403)
  assert.match(payload.error, /permission/i)
  assert.equal(continued, false)

  requirePermission('photos.hide')(
    { auth: { permissions: profiles['Media Volunteer'] } },
    response,
    () => {
      continued = true
    },
  )
  assert.equal(continued, true)
})

test('direct API requests enforce the five default role profiles', async (t) => {
  t.after(() => mock.restoreAll())
  const users = Object.keys(profiles).map((role, index) =>
    makeUser({
      id: `role-${index}`,
      _id: `role-${index}`,
      role,
      roles: [role],
      isPlatformAdmin: role === 'platform-admin',
    }),
  )
  const roles = Object.entries(profiles).map(([name, permissions]) => ({
    name,
    permissions,
  }))
  const store = mockStore(users, roles)
  for (const user of users) await store.signIn(user, user.id)
  for (const model of [
    AlbumModel,
    ContactMessageModel,
    EventModel,
    NewsModel,
  ]) {
    mock.method(model, 'find', () => ({
      sort() {
        return this
      },
      skip() {
        return this
      },
      limit() {
        return this
      },
      lean: async () => [],
    }))
    mock.method(model, 'countDocuments', async () => 0)
  }
  const id = '507f1f77bcf86cd799439011'
  const cases = [
    [
      'platform-admin',
      '/api/admin/content/news',
      'news',
      `/api/auth/users/role-0`,
      'PATCH',
    ],
    [
      'association-admin',
      '/api/admin/content/news',
      'news',
      `/api/auth/users/${id}`,
      'DELETE',
    ],
    [
      'Media Volunteer',
      '/api/admin/content/albums',
      'albums',
      `/api/admin/content/albums/${id}`,
      'DELETE',
    ],
    [
      'Coach',
      '/api/admin/content/events',
      'events',
      `/api/admin/content/events/${id}/visibility`,
      'PATCH',
    ],
    [
      'Office Helper',
      '/api/auth/messages',
      'news',
      `/api/auth/messages/${id}`,
      'DELETE',
    ],
  ]
  await withServer(createApp({}), async (base) => {
    for (const [role, readPath, createKey, deniedPath, method] of cases) {
      const user = users.find((item) => item.role === role)
      const headers = { 'x-session-token': user.id }
      const read = await fetch(`${base}${readPath}`, { headers })
      assert.equal(read.status, 200, `${role}: read`)
      const create = await postJson(
        base,
        `/api/admin/content/${createKey}`,
        {},
        {
          headers,
        },
      )
      assert.equal(create.status, 400, `${role}: create reaches validation`)
      const denied = await postJson(
        base,
        deniedPath,
        { enabled: false },
        {
          method,
          headers,
        },
      )
      assert.equal(denied.status, 403, `${role}: denied action`)
    }
  })
})

test('default roles enforce collection and singleton gates on direct requests', async (t) => {
  t.after(() => mock.restoreAll())
  const users = Object.keys(profiles).map((role, index) =>
    makeUser({
      id: `matrix-${index}`,
      _id: `matrix-${index}`,
      role,
      roles: [role],
      isPlatformAdmin: role === 'platform-admin',
    }),
  )
  const store = mockStore(
    users,
    Object.entries(profiles).map(([name, permissions]) => ({
      name,
      permissions,
    })),
  )
  for (const user of users) await store.signIn(user, user.id)
  for (const { Model } of Object.values(collections)) {
    mock.method(Model, 'find', () => ({
      sort() {
        return this
      },
      skip() {
        return this
      },
      limit() {
        return this
      },
      lean: async () => [],
    }))
    mock.method(Model, 'findById', async () => null)
    mock.method(Model, 'countDocuments', async () => 0)
    mock.method(Model.prototype, 'save', async () => {
      throw new Error('Unexpected persistence in permission test')
    })
  }
  mock.method(AlbumModel, 'exists', async () => null)
  mock.method(SubAlbumModel, 'exists', async () => null)
  for (const [Model] of Object.values(singletons)) {
    mock.method(Model, 'findOne', () =>
      Object.assign(Promise.resolve(null), { lean: async () => null }),
    )
  }
  const media = ['albums', 'subalbums', 'photos', 'videos']
  const canAccess = (role, key, action) => {
    if (['platform-admin', 'association-admin'].includes(role)) return true
    if (role === 'Media Volunteer')
      return media.includes(key) && action !== 'delete'
    if (role === 'Coach')
      return (
        ['events', 'medals'].includes(key) &&
        action !== 'hide' &&
        action !== 'delete'
      )
    return (
      ['news', 'faqs'].includes(key) && action !== 'hide' && action !== 'delete'
    )
  }
  const id = '507f1f77bcf86cd799439011'
  await withServer(createApp({}), async (base) => {
    for (const user of users) {
      const headers = { 'x-session-token': user.id }
      for (const key of Object.keys(collections)) {
        const path = `/api/admin/content/${key}`
        const requests = [
          ['view', path, 'GET', undefined, 200],
          ['create', path, 'POST', {}, 400],
          ['edit', `${path}/${id}`, 'PATCH', {}, 404],
          [
            'hide',
            `${path}/${id}/visibility`,
            'PATCH',
            { visible: false },
            404,
          ],
          ['delete', `${path}/${id}`, 'DELETE', {}, 404],
        ]
        for (const [
          action,
          endpoint,
          method,
          body,
          allowedStatus,
        ] of requests) {
          const response =
            method === 'GET'
              ? await fetch(`${base}${endpoint}`, { headers })
              : await postJson(base, endpoint, body, { method, headers })
          assert.equal(
            response.status,
            canAccess(user.role, key, action) ? allowedStatus : 403,
            `${user.role}: ${action} ${key}`,
          )
        }
      }
      for (const key of Object.keys(singletons)) {
        const response = await fetch(
          `${base}/api/admin/content/single/${key}`,
          {
            headers,
          },
        )
        const allowed = ['platform-admin', 'association-admin'].includes(
          user.role,
        )
        assert.equal(
          response.status,
          allowed ? 200 : 403,
          `${user.role}: view ${key}`,
        )
        const edit = await postJson(
          base,
          `/api/admin/content/single/${key}`,
          key === 'contact' ? { email: 'not-an-email' } : {},
          { method: 'PUT', headers },
        )
        assert.equal(
          edit.status,
          allowed && key !== 'navbar' ? 400 : 403,
          `${user.role}: edit ${key}`,
        )
      }
    }
  })
})
