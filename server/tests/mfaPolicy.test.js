import assert from 'node:assert/strict'
import test, { mock } from 'node:test'
import { createApp } from '../src/app.js'
import { resetMfa } from '../src/services/mfaReset.js'
import { generateTotpCode, hashPassword } from '../src/utils/crypto.js'
import { issueTicket, verifyTicket } from '../src/utils/mfaTicket.js'
import { makeUser, mockStore, PASSWORD } from './helpers/accounts.js'
import { postJson, withServer } from './helpers/http.js'

const OPERATOR_KEY = 'operator-key-for-tests-only'
const operatorKeyHash = hashPassword(OPERATOR_KEY)
const wrongCode = (secret) =>
  generateTotpCode(secret) === '000000' ? '111111' : '000000'

async function send(base, path, body, token) {
  const response = await postJson(base, `/api/auth${path}`, body, {
    headers: token ? { 'x-session-token': token } : {},
  })
  return {
    status: response.status,
    body: await response.json(),
    cookies: response.headers.getSetCookie(),
  }
}

test('wrong authenticator codes lock the account', async (t) => {
  t.after(() => mock.restoreAll())
  const user = makeUser()
  mockStore([user])
  const login = { email: user.email, password: PASSWORD }
  await withServer(createApp({}), async (base) => {
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      // A password-only request between guesses must not reset the counter.
      if (attempt < 5) {
        const step = await send(base, '/login', login)
        assert.equal(step.body.code, 'MFA_REQUIRED')
      }
      const result = await send(base, '/login', {
        ...login,
        totpCode: wrongCode(user.plainSecret),
      })
      assert.equal(result.status, 401)
      assert.equal(user.failedLoginAttempts, attempt)
    }
    const totpCode = generateTotpCode(user.plainSecret)
    const locked = await send(base, '/login', { ...login, totpCode })
    assert.equal(locked.status, 401)

    user.lockedUntil = new Date(Date.now() - 1)
    const recovered = await send(base, '/login', { ...login, totpCode })
    assert.equal(recovered.status, 200)
    assert.equal(user.failedLoginAttempts, 0)
    assert.equal(user.lockedUntil, null)
  })
})

test('parallel guesses cannot exceed the attempt limit', async (t) => {
  t.after(() => mock.restoreAll())
  const user = makeUser()
  mockStore([user])
  await withServer(createApp({}), async (base) => {
    const results = await Promise.all(
      Array.from({ length: 12 }, () =>
        send(base, '/login', {
          email: user.email,
          password: PASSWORD,
          totpCode: wrongCode(user.plainSecret),
        }),
      ),
    )
    assert.equal(results.filter((r) => r.status === 401).length, 12)
    assert.equal(user.failedLoginAttempts, 5)
    assert.ok(user.lockedUntil > new Date())
  })
})

test('unknown, disabled and locked accounts return the same login failure', async (t) => {
  t.after(() => mock.restoreAll())
  const user = makeUser()
  const disabled = makeUser({
    id: 'disabled',
    _id: 'disabled',
    email: 'disabled@example.test',
    enabled: false,
  })
  mockStore([user, disabled])
  await withServer(createApp({}), async (base) => {
    const body = { email: 'unknown@example.test', password: 'wrong-password' }
    const unknown = await send(base, '/login', body)
    const inactive = await send(base, '/login', {
      ...body,
      email: disabled.email,
    })
    assert.equal(unknown.status, 401)
    assert.deepEqual(inactive, unknown)

    for (let attempt = 0; attempt < 6; attempt += 1) {
      const result = await send(base, '/login', { ...body, email: user.email })
      assert.deepEqual(result, unknown)
    }
    assert.equal(user.failedLoginAttempts, 5)
    assert.ok(user.lockedUntil > new Date())
  })
})

test('first enrolment needs an operator code and works once', async (t) => {
  t.after(() => mock.restoreAll())
  const user = makeUser({
    role: 'platform-admin',
    isPlatformAdmin: true,
    mfaEnabled: false,
    totpSecret: null,
  })
  mockStore([user])
  const login = { email: user.email, password: PASSWORD }
  await withServer(createApp({}), async (base) => {
    const bare = await send(base, '/login', login)
    assert.equal(bare.body.code, 'MFA_ENROLMENT_CODE_REQUIRED')
    assert.equal(bare.body.secret, undefined)

    const forged = await send(base, '/login', {
      ...login,
      enrolmentCode: 'zzzzzzzz.0000',
    })
    assert.equal(forged.status, 401)
    assert.equal(user.failedLoginAttempts, 1)

    const { enrolmentCode } = await resetMfa({
      email: user.email,
      operator: 'Tester',
      operatorKey: OPERATOR_KEY,
      operatorKeyHash,
    })
    const setup = await send(base, '/login', { ...login, enrolmentCode })
    assert.equal(setup.body.code, 'MFA_SETUP_REQUIRED')
    assert.deepEqual(setup.cookies, [])

    const verified = await send(base, '/mfa/bootstrap/verify', {
      setupToken: setup.body.setupToken,
      code: generateTotpCode(setup.body.secret),
    })
    assert.equal(verified.status, 200)
    assert.equal(user.mfaEnabled, true)

    const reused = await send(base, '/login', { ...login, enrolmentCode })
    assert.equal(reused.body.code, 'MFA_REQUIRED')
  })
})

test('replacing an authenticator needs fresh authentication', async (t) => {
  t.after(() => mock.restoreAll())
  const user = makeUser()
  const original = user.totpSecret
  const store = mockStore([user])
  await store.signIn(user, 'first')
  await store.signIn(user, 'second')
  await withServer(createApp({}), async (base) => {
    const bare = await send(base, '/mfa/setup', {}, 'first')
    assert.equal(bare.status, 400)
    const noCode = await send(
      base,
      '/mfa/setup',
      { currentPassword: PASSWORD },
      'first',
    )
    assert.equal(noCode.status, 400)
    assert.equal(user.pendingTotpSecret, null)

    const setup = await send(
      base,
      '/mfa/setup',
      {
        currentPassword: PASSWORD,
        totpCode: generateTotpCode(user.plainSecret),
      },
      'first',
    )
    assert.equal(setup.status, 200)
    const code = generateTotpCode(setup.body.secret)
    const noTicket = await send(base, '/mfa/verify', { code }, 'first')
    assert.equal(noTicket.status, 400)
    const { ticket } = setup.body
    const otherSession = await send(
      base,
      '/mfa/verify',
      { code, ticket },
      'second',
    )
    assert.equal(otherSession.status, 400)
    assert.equal(user.totpSecret, original)
  })
  await withServer(createApp({}), async (base) => {
    const setup = await send(
      base,
      '/mfa/setup',
      {
        currentPassword: PASSWORD,
        totpCode: generateTotpCode(user.plainSecret),
      },
      'first',
    )
    const verified = await send(
      base,
      '/mfa/verify',
      {
        code: generateTotpCode(setup.body.secret),
        ticket: setup.body.ticket,
      },
      'first',
    )
    assert.equal(verified.status, 200)
    assert.notEqual(user.totpSecret, original)
    assert.equal(store.sessions.size, 0)
  })
})

test('operator reset requires the configured operator key', async (t) => {
  t.after(() => mock.restoreAll())
  const user = makeUser({ isPlatformAdmin: true })
  const original = user.totpSecret
  mockStore([user])
  const request = { email: user.email, operator: 'Tester' }
  for (const attempt of [
    { operatorKey: OPERATOR_KEY },
    { operatorKey: 'wrong-operator-key', operatorKeyHash },
    { operatorKey: OPERATOR_KEY, operatorKeyHash, operator: ' ' },
  ]) {
    await assert.rejects(resetMfa({ ...request, ...attempt }))
  }
  assert.equal(user.totpSecret, original)
  assert.equal(user.save.mock.callCount(), 0)
})

test('tickets expire and are bound to their purpose and state', () => {
  const ticket = issueTicket('enrol', ['u1', 'a'], 1000, { now: 0 })
  assert.equal(verifyTicket(ticket, 'enrol', ['u1', 'a'], { now: 999 }), true)
  assert.equal(verifyTicket(ticket, 'enrol', ['u1', 'a'], { now: 1000 }), false)
  assert.equal(verifyTicket(ticket, 'enrol', ['u1', 'b'], { now: 1 }), false)
  assert.equal(verifyTicket(ticket, 'replace', ['u1', 'a'], { now: 1 }), false)
})
