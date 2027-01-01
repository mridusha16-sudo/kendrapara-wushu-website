// Configuration, error handling and shutdown. No database is used.
import assert from 'node:assert/strict'
import { getServers } from 'node:dns'
import test, { mock } from 'node:test'
import mongoose from 'mongoose'
import { createApp } from '../src/app.js'
import { configureMongoDBDNS, connectDB } from '../src/config/db.js'
import { validateEnv } from '../src/config/env.js'
import { createShutdown } from '../src/config/shutdown.js'
import { errorHandler } from '../src/middleware/security.js'
import { AuditLogModel } from '../src/models/auditLogModel.js'
import { ContactMessageModel } from '../src/models/contentModels.js'
import { writeAuditEvent } from '../src/services/auditService.js'
import { withServer } from './helpers/http.js'

test('no origin is allowed when CLIENT_URL is missing', async () => {
  await withServer(createApp({}), async (base) => {
    const response = await fetch(`${base}/api/health`, {
      headers: { Origin: 'https://attacker.example' },
    })
    assert.equal(response.headers.get('access-control-allow-origin'), null)
  })
})

test('bad JSON and bad cookies are client errors, not server errors', async () => {
  await withServer(createApp({}), async (base) => {
    const response = await fetch(`${base}/api/content/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: 'session=%E0%' },
      body: '{not json',
    })
    assert.equal(response.status, 400)
    assert.match((await response.json()).error, /valid JSON/)
  })
})

test('a malformed record identifier is a client error', () => {
  const json = mock.fn()
  const status = mock.fn(() => ({ json }))
  const error = Object.assign(new Error('Cast failed'), { name: 'CastError' })
  errorHandler(error, {}, { status })
  assert.equal(status.mock.calls[0].arguments[0], 400)
})

test('proxy trust is off unless configured', () => {
  assert.equal(createApp({}).get('trust proxy'), 0)
  assert.equal(createApp({ TRUST_PROXY: '1' }).get('trust proxy'), 1)
})

test('environment validation', () => {
  assert.equal(validateEnv({}).valid, true)
  for (const environment of [
    { PORT: '70000' },
    { PORT: 'abc' },
    { CLIENT_URL: 'example.org' },
    { CLIENT_URL: 'https://example.org/path' },
    { TRUST_PROXY: 'true' },
    { MFA_ENCRYPTION_KEY: 'short' },
    { SMTP_HOST: 'smtp.example.org' },
    {
      SMTP_HOST: 'smtp.example.org',
      SMTP_PORT: '587',
      EMAIL_FROM: 'admin@example.org',
    },
    {
      SMTP_HOST: 'smtp.example.org',
      SMTP_PORT: '587',
      EMAIL_FROM: 'admin@example.org',
      CLIENT_URL: 'https://example.org/admin',
    },
    { SMTP_PORT: 'not-a-port', EMAIL_FROM: 'nope' },
    { SMTP_USER: 'fixture-user' },
    { NODE_ENV: 'production' },
  ]) {
    assert.equal(validateEnv(environment).valid, false)
  }
  const production = {
    NODE_ENV: 'production',
    MONGODB_URI: 'mongodb://localhost/app',
    CLIENT_URL: 'https://example.org',
    MFA_ENCRYPTION_KEY: 'x'.repeat(32),
  }
  assert.deepEqual(validateEnv(production), { valid: true, errors: [] })
  const insecure = { ...production, CLIENT_URL: 'http://example.org' }
  assert.equal(validateEnv(insecure).valid, false)
})

test('database defaults preserve system DNS and do not log connection details', async (t) => {
  const previous = process.env.MONGODB_DNS_SERVERS
  t.after(() => {
    if (previous === undefined) delete process.env.MONGODB_DNS_SERVERS
    else process.env.MONGODB_DNS_SERVERS = previous
    mock.restoreAll()
  })
  delete process.env.MONGODB_DNS_SERVERS
  const servers = getServers()
  configureMongoDBDNS()
  assert.deepEqual(getServers(), servers)
  mock.method(mongoose, 'connect', async () => {
    throw new Error('private connection detail')
  })
  const logged = mock.method(console, 'error', () => {})
  assert.equal(await connectDB('fixture-uri'), false)
  assert.doesNotMatch(
    JSON.stringify(logged.mock.calls[0].arguments),
    /private connection detail/,
  )
})

test('shutdown closes the server, then the database, once', async () => {
  const order = []
  const shutdown = createShutdown({
    server: {
      close: (done) => {
        order.push('server')
        done()
      },
    },
    disconnect: async () => order.push('database'),
    exit: (code) => order.push(code),
    log: () => {},
  })
  await Promise.all([shutdown('SIGTERM'), shutdown('SIGINT')])
  assert.deepEqual(order, ['server', 'database', 0])
})

test('contact submissions enforce the agreed lengths and retain messages for a year', async () => {
  assert.ok(
    ContactMessageModel.schema
      .indexes()
      .some(
        ([keys, options]) =>
          keys.receivedAt === 1 && options.expireAfterSeconds === 31536000,
      ),
  )
  await withServer(createApp({}), async (base) => {
    const payload = {
      contactName: 'A valid name',
      contactEmail: 'visitor@example.com',
      contactPhone: '',
      contactTopic: 'General enquiry',
      contactMessage: 'A valid message',
    }
    for (const invalid of [
      { contactName: 'x'.repeat(121) },
      { contactTopic: 'x'.repeat(121) },
      { contactMessage: 'x'.repeat(3001) },
    ]) {
      const response = await fetch(`${base}/api/content/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, ...invalid }),
      })
      assert.equal(response.status, 400)
    }
  })
})

test('contact storage failures do not expose internal error details', async (t) => {
  t.after(() => mock.restoreAll())
  mock.method(ContactMessageModel, 'create', async () => {
    throw new Error('private storage detail')
  })
  const logged = mock.method(console, 'error', () => {})
  await withServer(createApp({}), async (base) => {
    const response = await fetch(`${base}/api/content/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contactName: 'Test visitor',
        contactEmail: 'visitor@example.test',
        contactTopic: 'Other',
        contactMessage: 'A valid message',
      }),
    })
    assert.equal(response.status, 500)
    assert.deepEqual(await response.json(), {
      error: 'Unable to send your enquiry right now.',
    })
  })
  assert.doesNotMatch(
    JSON.stringify(logged.mock.calls[0].arguments),
    /private storage detail/,
  )
})

test('audit events persist redacted metadata and preserve dates', async (t) => {
  t.after(() => mock.restoreAll())
  const saved = mock.method(AuditLogModel, 'create', async (entry) => entry)
  const timestamp = new Date('2026-12-27T12:00:00Z')
  const event = await writeAuditEvent({
    actor: 'operator@example.com',
    actorRole: 'association-admin',
    action: 'test.audit',
    before: { passwordHash: 'secret', updatedAt: timestamp },
    request: {
      ip: '127.0.0.1',
      get: () => 'Test Browser',
    },
  })
  assert.equal(event.actorRole, 'association-admin')
  assert.equal(event.ip, '127.0.0.1')
  assert.equal(event.device, 'Test Browser')
  assert.equal(event.before.passwordHash, '[redacted]')
  assert.equal(event.before.updatedAt, timestamp)
  assert.equal(saved.mock.calls[0].arguments[0], event)
})

test('audit storage failure is not reported as success', async (t) => {
  t.after(() => mock.restoreAll())
  mock.method(AuditLogModel, 'create', async () => {
    throw new Error('audit storage unavailable')
  })
  await assert.rejects(
    writeAuditEvent({ action: 'test.audit' }),
    /audit storage unavailable/,
  )
  assert.equal(AuditLogModel.schema.options.bufferCommands, false)
})

test('new audit records can still be appended', async (t) => {
  t.after(() => mock.restoreAll())
  const insert = mock.method(
    AuditLogModel.collection,
    'insertOne',
    async () => ({
      acknowledged: true,
    }),
  )
  const entry = await AuditLogModel.create({ action: 'test.audit' })
  assert.equal(entry.action, 'test.audit')
  assert.equal(insert.mock.callCount(), 1)
})

test('audit model rejects updates and deletes before database access', async () => {
  const operations = [
    () => AuditLogModel.updateOne({}, { action: 'changed' }),
    () => AuditLogModel.updateMany({}, { action: 'changed' }),
    () => AuditLogModel.replaceOne({}, { action: 'changed' }),
    () => AuditLogModel.findOneAndUpdate({}, { action: 'changed' }),
    () => AuditLogModel.findOneAndReplace({}, { action: 'changed' }),
    () => AuditLogModel.deleteOne({}),
    () => AuditLogModel.deleteMany({}),
    () => AuditLogModel.findOneAndDelete({}),
    () => AuditLogModel.bulkWrite([{ deleteOne: { filter: {} } }]),
  ]
  const existing = new AuditLogModel({ action: 'test.audit' })
  existing.isNew = false
  operations.push(
    () => existing.save(),
    () => existing.updateOne({ action: 'changed' }),
    () => existing.deleteOne(),
  )
  for (const operation of operations) {
    await assert.rejects(operation(), /Audit records are append-only/)
  }
})
