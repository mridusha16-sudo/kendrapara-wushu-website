// Content rules from the CMS requirements. No database is used.
import assert from 'node:assert/strict'
import test, { mock } from 'node:test'
import { collections, fieldChoices } from '../../client/src/admin/sections.js'
import { createApp } from '../src/app.js'
import { AuditLogModel } from '../src/models/auditLogModel.js'
import * as models from '../src/models/contentModels.js'
import { UserModel } from '../src/models/userRoleModel.js'
import {
  ALT_FIELDS,
  COLLECTION_RULES,
  validateContent,
} from '../src/models/contentRules.js'
import {
  collections as apiCollections,
  pickFields,
} from '../src/routes/contentAdminHelpers.js'
import { associationAdminPermissions } from '../src/utils/rolePermissions.js'
import { makeUser, mockStore } from './helpers/accounts.js'
import { postJson, withServer } from './helpers/http.js'

const creating = { creating: true }
const news = {
  headline: 'Headline',
  shortDescription: 'Summary',
  fullContent: 'Content',
  coverImage: 'https://res.cloudinary.com/demo/image/upload/a.webp',
  coverImageAlt: 'Description',
  publicationDate: '2026-12-27',
  category: 'Training',
}

test('a new record needs every required field', () => {
  assert.deepEqual(validateContent('news', news, news, creating), [])
  const errors = validateContent('news', {}, {}, creating)
  assert.equal(errors.length, COLLECTION_RULES.news.required.length)
  assert.match(errors[0], /Headline is required/)
})

test('limits, choices and image descriptions are enforced', () => {
  for (const change of [
    { headline: 'x'.repeat(121) },
    { shortDescription: 'x'.repeat(501) },
    { fullContent: 'x'.repeat(20001) },
    { category: 'Other' },
    { coverImageAlt: ' ' },
  ]) {
    const record = { ...news, ...change }
    assert.equal(validateContent('news', record, record, creating).length, 1)
  }
  const dojo = { disciplines: ['Taolu', 'Karate'] }
  assert.equal(validateContent('dojos', dojo, dojo, {}).length, 1)
  const medal = { competitionYear: 0 }
  assert.equal(validateContent('medals', medal, medal, {}).length, 1)
})

test('an edit is judged only on the fields it submits', () => {
  // An older record with most required values missing.
  const legacy = { headline: 'New headline' }
  const edit = { headline: 'New headline' }
  assert.deepEqual(validateContent('news', edit, legacy, {}), [])
  const blanked = { headline: '' }
  assert.equal(validateContent('news', blanked, blanked, {}).length, 1)
})

test('sponsors do not require or accept a sponsor/partner category', () => {
  const record = {
    name: 'Organisation',
    logo: 'https://example.test/logo.webp',
    description: 'Description',
    websiteUrl: 'https://example.test',
  }
  assert.deepEqual(validateContent('sponsors', record, record, creating), [])
  assert.deepEqual(
    pickFields(models.SponsorModel, { ...record, category: 'Partner' }),
    record,
  )
  assert.equal(
    collections
      .find((section) => section.key === 'sponsors')
      .fields.includes('category'),
    false,
  )
})

test('content validation errors are useful but storage failures stay private', async (t) => {
  t.after(() => mock.restoreAll())
  const user = makeUser({ role: 'association-admin', roles: [] })
  const store = mockStore(
    [user],
    [{ name: 'association-admin', permissions: associationAdminPermissions }],
  )
  await store.signIn(user)
  mock.method(models.NewsModel.prototype, 'save', async () => {
    throw new Error('private database detail')
  })
  const logged = mock.method(console, 'error', () => {})
  const headers = { 'x-session-token': 'token' }
  await withServer(createApp({}), async (base) => {
    const invalid = await postJson(
      base,
      '/api/admin/content/news',
      { ...news, coverImage: 'https://example.test/image.webp' },
      { headers },
    )
    assert.equal(invalid.status, 400)
    assert.match((await invalid.json()).error, /Cloudinary image URL/)
    const failure = await postJson(base, '/api/admin/content/news', news, {
      headers,
    })
    assert.equal(failure.status, 500)
    assert.deepEqual(await failure.json(), {
      error: 'Something went wrong. Please try again later.',
    })
  })
  assert.equal(logged.mock.callCount(), 1)
  assert.doesNotMatch(
    JSON.stringify(logged.mock.calls[0].arguments),
    /private database detail/,
  )
})

test('content audit failure is reported after the mocked content write', async (t) => {
  t.after(() => mock.restoreAll())
  const user = makeUser({ role: 'association-admin', roles: [] })
  const store = mockStore(
    [user],
    [{ name: 'association-admin', permissions: associationAdminPermissions }],
  )
  await store.signIn(user)
  UserModel.findById.mock.mockImplementation(() =>
    Object.assign(Promise.resolve(user), {
      select: () => ({ lean: async () => user }),
    }),
  )
  const saved = mock.method(models.NewsModel.prototype, 'save', async () => {})
  AuditLogModel.create.mock.mockImplementation(async () => {
    throw new Error('audit unavailable')
  })
  mock.method(console, 'error', () => {})
  await withServer(createApp({}), async (base) => {
    const response = await postJson(base, '/api/admin/content/news', news, {
      headers: { 'x-session-token': 'token' },
    })
    assert.equal(response.status, 500)
  })
  assert.equal(saved.mock.callCount(), 1)
})

test('every API collection has rules that match the admin screens', () => {
  assert.deepEqual(
    Object.keys(COLLECTION_RULES).sort(),
    Object.keys(apiCollections).sort(),
  )
  for (const section of collections) {
    const rules = COLLECTION_RULES[section.key]
    assert.deepEqual(section.required, rules.required, section.key)
    for (const [field, choices] of Object.entries(rules.choices || {})) {
      assert.deepEqual(fieldChoices(section.key, field), choices)
    }
    const { Model } = apiCollections[section.key]
    for (const field of section.fields) {
      assert.ok(Model.schema.paths[field], `${section.key}.${field}`)
    }
    const alt = ALT_FIELDS[section.key]?.[1]
    if (alt) assert.ok(section.fields.includes(alt), section.key)
  }
  assert.ok(models.NewsModel.schema.paths.coverImageAlt)
})
