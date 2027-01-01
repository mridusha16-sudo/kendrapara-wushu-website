import assert from 'node:assert/strict'
import test, { mock } from 'node:test'
import { createApp } from '../src/app.js'
import { AuditLogModel } from '../src/models/auditLogModel.js'
import { UserModel } from '../src/models/userRoleModel.js'
import { uploadImage } from '../src/services/mediaAdapter.js'
import { makeUser, mockStore } from './helpers/accounts.js'
import { withServer } from './helpers/http.js'

test('Cloudinary adapter rejects a mismatched image signature', async () => {
  await assert.rejects(
    uploadImage(Buffer.from('not a png'), 'image/png', 'kendrapara/photos'),
    (error) => error.status === 400,
  )
})

test('Cloudinary adapter enforces the five megabyte image limit', async () => {
  const tooLarge = Buffer.alloc(5 * 1024 * 1024 + 1)
  await assert.rejects(
    uploadImage(tooLarge, 'image/jpeg', 'kendrapara/photos'),
    (error) => error.status === 400,
  )
})

test('Cloudinary adapter signs an HTTPS upload without sending real requests', async (t) => {
  const names = [
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
  ]
  const previous = Object.fromEntries(
    names.map((name) => [name, process.env[name]]),
  )
  t.after(() => {
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name]
      else process.env[name] = previous[name]
    }
    mock.restoreAll()
  })
  process.env.CLOUDINARY_CLOUD_NAME = 'fixture-cloud'
  process.env.CLOUDINARY_API_KEY = 'fixture-key'
  process.env.CLOUDINARY_API_SECRET = 'fixture-secret'
  let request
  mock.method(globalThis, 'fetch', async (url, options) => {
    request = { url: String(url), options }
    return new Response(
      JSON.stringify({
        secure_url:
          'https://res.cloudinary.com/fixture-cloud/image/upload/test.webp',
      }),
      { status: 200 },
    )
  })
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const result = await uploadImage(png, 'image/png', 'kendrapara/photos')
  assert.equal(
    result,
    'https://res.cloudinary.com/fixture-cloud/image/upload/test.webp',
  )
  assert.match(
    request.url,
    /^https:\/\/api\.cloudinary\.com\/v1_1\/fixture-cloud\//,
  )
  assert.equal(request.options.method, 'POST')
  assert.equal(request.options.body.get('api_key'), 'fixture-key')
  assert.equal(request.options.body.get('folder'), 'kendrapara/photos')
  assert.equal(request.options.body.get('api_secret'), null)
  assert.ok(request.options.body.get('signature'))
})

test('Cloudinary adapter fails closed without provider configuration', async (t) => {
  const names = [
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
  ]
  const previous = Object.fromEntries(
    names.map((name) => [name, process.env[name]]),
  )
  t.after(() => {
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name]
      else process.env[name] = previous[name]
    }
  })
  for (const name of names) delete process.env[name]
  await assert.rejects(
    uploadImage(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      'image/png',
      'kendrapara/photos',
    ),
    (error) => error.status === 503,
  )
})

test('media audit failures are server errors without internal details', async (t) => {
  const names = [
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
  ]
  const previous = Object.fromEntries(
    names.map((name) => [name, process.env[name]]),
  )
  t.after(() => {
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name]
      else process.env[name] = previous[name]
    }
    mock.restoreAll()
  })
  process.env.CLOUDINARY_CLOUD_NAME = 'fixture-cloud'
  process.env.CLOUDINARY_API_KEY = 'fixture-key'
  process.env.CLOUDINARY_API_SECRET = 'fixture-secret'
  const user = makeUser()
  const store = mockStore(
    [user],
    [{ name: 'Coach', permissions: ['events.create'] }],
  )
  await store.signIn(user)
  UserModel.findById.mock.mockImplementation(() =>
    Object.assign(Promise.resolve(user), {
      select: () => ({ lean: async () => user }),
    }),
  )
  AuditLogModel.create.mock.mockImplementation(async () => {
    throw new Error('private audit failure')
  })
  mock.method(console, 'error', () => {})
  const realFetch = globalThis.fetch
  mock.method(globalThis, 'fetch', (url, options) => {
    if (String(url).startsWith('https://api.cloudinary.com/')) {
      return Promise.resolve(
        new Response(
          JSON.stringify({
            secure_url: 'https://res.cloudinary.com/fixture/image/upload/a.png',
          }),
          { status: 200 },
        ),
      )
    }
    return realFetch(url, options)
  })
  await withServer(createApp({}), async (base) => {
    const response = await fetch(`${base}/api/admin/media/events`, {
      method: 'POST',
      headers: { 'x-session-token': 'token', 'content-type': 'image/png' },
      body: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    })
    assert.equal(response.status, 500)
    assert.deepEqual(await response.json(), {
      error: 'Something went wrong. Please try again later.',
    })
  })
})
