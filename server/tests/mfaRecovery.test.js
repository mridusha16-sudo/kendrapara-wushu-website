import assert from 'node:assert/strict'
import test, { mock } from 'node:test'
import { createApp } from '../src/app.js'
import { AuditLogModel } from '../src/models/auditLogModel.js'
import {
  MfaRecoveryTokenModel,
  SessionModel,
  UserModel,
} from '../src/models/userRoleModel.js'
import { withServer, postJson } from './helpers/http.js'

const attempts = [
  [
    '/api/auth/mfa/recover',
    { email: 'admin@example.com', password: 'CorrectPassphrase2026!' },
  ],
  [
    '/api/auth/mfa/recover/verify',
    { recoveryToken: 'any-token', code: '123456' },
  ],
]

test('MFA recovery never issues a secret, token or session', async (t) => {
  t.after(() => mock.restoreAll())
  mock.method(AuditLogModel, 'create', async (entry) => entry)
  const calls = [
    mock.method(UserModel, 'findOne', async () => null),
    mock.method(UserModel, 'findById', async () => null),
    mock.method(SessionModel, 'create', async () => null),
    mock.method(MfaRecoveryTokenModel, 'create', async () => null),
  ]
  await withServer(createApp({}), async (base) => {
    for (const [path, body] of attempts) {
      const response = await postJson(base, path, body)
      assert.equal(response.status, 403, path)
      assert.deepEqual(Object.keys(await response.json()), ['error'])
      assert.deepEqual(response.headers.getSetCookie(), [])
    }
  })
  for (const call of calls) assert.equal(call.mock.callCount(), 0)
})
