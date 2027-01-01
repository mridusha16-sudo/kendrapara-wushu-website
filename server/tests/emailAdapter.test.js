import assert from 'node:assert/strict'
import test, { mock } from 'node:test'
import { createApp } from '../src/app.js'
import { AuditLogModel } from '../src/models/auditLogModel.js'
import {
  PasswordResetTokenModel,
  SessionModel,
  UserModel,
} from '../src/models/userRoleModel.js'
import {
  createConfiguredEmailAdapter,
  createEmailAdapter,
} from '../src/services/emailAdapter.js'
import { verifyPassword } from '../src/utils/crypto.js'
import { postJson, withServer } from './helpers/http.js'

test('email adapter sends text-only reset and account setup links', async () => {
  const sent = []
  const adapter = createEmailAdapter({
    transport: { sendMail: async (message) => sent.push(message) },
    from: 'association@example.org',
    clientUrl: 'https://example.org',
  })
  const expiresAt = new Date('2026-12-27T12:00:00Z')
  await adapter.sendPasswordResetEmail({
    email: 'user@example.org',
    token: 'reset-token',
    expiresAt,
  })
  await adapter.sendAccountSetupEmail({
    email: 'new-user@example.org',
    token: 'setup-token',
    expiresAt,
  })

  assert.equal(sent.length, 2)
  assert.equal(sent[0].from, 'association@example.org')
  assert.equal(sent[0].to, 'user@example.org')
  assert.match(sent[0].text, /\/admin\/\?token=reset-token/)
  assert.equal(sent[0].html, undefined)
  assert.match(sent[1].text, /token=setup-token&setup=1/)
  assert.match(sent[1].subject, /set up/i)
})

test('email adapter refuses missing message fields and missing configuration', () => {
  assert.throws(() => createEmailAdapter({}), /required/)
  const adapter = createEmailAdapter({
    transport: { sendMail: async () => {} },
    from: 'association@example.org',
    clientUrl: 'http://localhost:5173',
  })
  assert.throws(
    () => adapter.sendPasswordResetEmail({ email: 'user@example.org' }),
    /required/,
  )
})

test('SMTP configuration creates an adapter without contacting a provider', () => {
  assert.equal(createConfiguredEmailAdapter({}), null)
  const adapter = createConfiguredEmailAdapter({
    SMTP_HOST: 'smtp.example.org',
    SMTP_PORT: '587',
    SMTP_SECURE: 'false',
    SMTP_USER: 'fixture-user',
    SMTP_PASSWORD: 'fixture-password-only-for-this-test',
    EMAIL_FROM: 'association@example.org',
    CLIENT_URL: 'https://example.org',
  })
  assert.equal(typeof adapter.sendPasswordResetEmail, 'function')
  assert.equal(typeof adapter.sendAccountSetupEmail, 'function')
})

test('account setup consumes only its setup token and stores the chosen password', async (t) => {
  t.after(() => mock.restoreAll())
  mock.method(AuditLogModel, 'create', async (entry) => entry)
  const account = {
    id: 'account-1',
    email: 'new-user@example.org',
    role: 'Coach',
    roles: ['Coach'],
    enabled: true,
    passwordHash: 'temporary-hash',
    save: async () => {},
  }
  const findToken = mock.method(
    PasswordResetTokenModel,
    'findOneAndDelete',
    async (query) => {
      assert.equal(query.purpose, 'account-setup')
      assert.ok(query.tokenHash)
      return { userId: account.id }
    },
  )
  mock.method(PasswordResetTokenModel, 'deleteMany', async () => {})
  mock.method(SessionModel, 'deleteMany', async () => {})
  mock.method(UserModel, 'findById', async () => account)
  const app = createApp({})
  const newPassword = 'Association-setup-phrase-284'
  await withServer(app, async (base) => {
    const response = await postJson(base, '/api/auth/setup-account', {
      token: 'single-use-setup-token',
      newPassword,
    })
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { ok: true })
  })
  assert.equal(findToken.mock.callCount(), 1)
  assert.equal(verifyPassword(newPassword, account.passwordHash), true)
})
