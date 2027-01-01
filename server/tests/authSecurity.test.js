// Login, MFA, lockout, attempt release and operator reset against a real test
// database. Every account is created for this run; see helpers/roleFixtures.js.
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import test from 'node:test'
import mongoose from 'mongoose'
import { createApp } from '../src/app.js'
import { AuditLogModel } from '../src/models/auditLogModel.js'
import { UserModel } from '../src/models/userRoleModel.js'
import { resetMfa } from '../src/services/mfaReset.js'
import {
  clearAttempts,
  releaseAttempt,
  reserveAttempt,
} from '../src/services/loginAttempts.js'
import { LOGIN_LOCK_MS } from '../src/utils/authPolicy.js'
import {
  encryptSecret,
  generateTotpCode,
  generateTotpSecret,
  hashPassword,
  verifyTotp,
} from '../src/utils/crypto.js'
import { postJson, withServer } from './helpers/http.js'
import {
  connectTestDatabase,
  withRoleFixtures,
} from './helpers/roleFixtures.js'
import { resolveTestDatabase } from './helpers/testDatabase.js'

const { uri: TEST_DB_URI, skip } = resolveTestDatabase()
process.env.MFA_ENCRYPTION_KEY = 'test-only-mfa-encryption-key-0000000000'

// One account per scenario, so their counters cannot affect each other.
export const DEFINITIONS = {
  'platform-admin': ['account.manage'],
  guesser: ['events.view'],
  parallel: ['events.view'],
  stepper: ['events.view'],
  rolling: ['events.view'],
}

const wrongCode = (secret) =>
  ['000000', '111111', '222222', '333333'].find(
    (code) => !verifyTotp(secret, code),
  )

async function send(base, path, body, cookie) {
  const response = await postJson(base, `/api/auth${path}`, body, {
    headers: cookie ? { Cookie: cookie } : {},
  })
  const session = response.headers
    .getSetCookie()
    .map((value) => value.split(';')[0])
    .find((value) => value.startsWith('session='))
  return { status: response.status, body: await response.json(), session }
}

async function me(base, cookie) {
  const response = await fetch(`${base}/api/auth/me`, {
    headers: { Cookie: cookie },
  })
  return response.status
}

// A fresh app per scenario gives each one fresh in-memory rate limits.
const withApp = (run) =>
  withServer(createApp({ CLIENT_URL: 'http://localhost:5173' }), run)

const stored = async (fixtures, key) =>
  UserModel.findById(fixtures.users[key]._id)

async function enableMfa(fixtures, key) {
  const secret = generateTotpSecret()
  await UserModel.updateOne(
    { _id: fixtures.users[key]._id },
    { mfaEnabled: true, totpSecret: encryptSecret(secret) },
  )
  return secret
}

export async function runSecurityScenarios(t, fixtures) {
  const login = (key) => ({
    email: fixtures.users[key].email,
    password: fixtures.password,
  })

  await t.test('login needs the password and the code', async () => {
    const secret = await enableMfa(fixtures, 'guesser')
    await withApp(async (base) => {
      const wrongPassword = await send(base, '/login', {
        ...login('guesser'),
        password: 'not-the-password',
      })
      assert.equal(wrongPassword.status, 401)
      const noCode = await send(base, '/login', login('guesser'))
      assert.equal(noCode.body.code, 'MFA_REQUIRED')
      assert.equal(noCode.session, undefined)
      const good = await send(base, '/login', {
        ...login('guesser'),
        totpCode: generateTotpCode(secret),
      })
      assert.equal(good.status, 200)
      assert.equal(await me(base, good.session), 200)
      assert.equal((await stored(fixtures, 'guesser')).failedLoginAttempts, 0)
    })
  })

  await t.test('five wrong codes lock, then the lock expires', async () => {
    const secret = await enableMfa(fixtures, 'guesser')
    const attempt = (base, totpCode) =>
      send(base, '/login', { ...login('guesser'), totpCode })
    await withApp(async (base) => {
      for (let count = 1; count <= 5; count += 1) {
        const result = await attempt(base, wrongCode(secret))
        assert.equal(result.status, 401, `guess ${count}`)
      }
      const locked = await attempt(base, generateTotpCode(secret))
      assert.equal(locked.status, 401)
      assert.ok((await stored(fixtures, 'guesser')).lockedUntil > new Date())

      // Move this test account's lock into the past instead of waiting.
      const { _id } = fixtures.users.guesser
      const expire = () =>
        UserModel.updateOne(
          { _id },
          { lockedUntil: new Date(Date.now() - 1000) },
        )
      await expire()
      assert.equal((await attempt(base, wrongCode(secret))).status, 401)
      assert.equal((await stored(fixtures, 'guesser')).failedLoginAttempts, 1)
      assert.equal((await attempt(base, generateTotpCode(secret))).status, 200)
      const after = await stored(fixtures, 'guesser')
      assert.equal(after.failedLoginAttempts, 0)
      assert.equal(after.lockedUntil, null)
    })
  })

  await t.test('parallel guesses cannot exceed the limit', async () => {
    const secret = await enableMfa(fixtures, 'parallel')
    await withApp(async (base) => {
      const results = await Promise.all(
        Array.from({ length: 12 }, () =>
          send(base, '/login', {
            ...login('parallel'),
            totpCode: wrongCode(secret),
          }),
        ),
      )
      assert.equal(results.filter((r) => r.status === 401).length, 12)
      assert.equal((await stored(fixtures, 'parallel')).failedLoginAttempts, 5)
    })
  })

  await t.test(
    'rolling reservations are atomic and expire on the boundary',
    async () => {
      const user = await stored(fixtures, 'rolling')
      const start = Date.now() - 3 * LOGIN_LOCK_MS
      for (let index = 0; index < 4; index += 1) {
        await reserveAttempt(user, start + index)
      }
      const aged = await reserveAttempt(user, start + LOGIN_LOCK_MS)
      assert.equal(aged.failedLoginAttempts, 4)
      await clearAttempts(user)

      const now = Date.now()
      const attempts = await Promise.all(
        Array.from({ length: 12 }, () => reserveAttempt(user, now)),
      )
      const reserved = attempts.filter(Boolean)
      assert.equal(reserved.length, 5)
      assert.equal((await stored(fixtures, 'rolling')).failedLoginAttempts, 5)
      assert.equal(await reserveAttempt(user, now + LOGIN_LOCK_MS - 1), null)
      const expired = await reserveAttempt(user, now + LOGIN_LOCK_MS)
      assert.equal(expired.failedLoginAttempts, 1)
      await clearAttempts(user)
      const active = await Promise.all(
        Array.from({ length: 5 }, () => reserveAttempt(user, now)),
      )
      await releaseAttempt(user, active[0])
      assert.equal((await stored(fixtures, 'rolling')).failedLoginAttempts, 4)
      await releaseAttempt(user, active[0])
      assert.equal((await stored(fixtures, 'rolling')).failedLoginAttempts, 4)
      await clearAttempts(user)
      const after = await stored(fixtures, 'rolling')
      assert.equal(after.failedLoginAttempts, 0)
      assert.equal(after.lockedUntil, null)
      assert.deepEqual(after.loginAttemptReservations, [])
      await UserModel.updateOne(
        { _id: user._id },
        {
          $set: { failedLoginAttempts: 4, lockedUntil: null },
          $unset: { loginAttemptReservations: 1 },
        },
      )
      const legacy = await reserveAttempt(user, now)
      assert.equal(legacy.failedLoginAttempts, 5)
      await clearAttempts(user)
    },
  )

  await t.test('a password-only step is released, not cleared', async () => {
    const secret = await enableMfa(fixtures, 'stepper')
    await withApp(async (base) => {
      for (let count = 1; count <= 4; count += 1) {
        await send(base, '/login', {
          ...login('stepper'),
          totpCode: wrongCode(secret),
        })
        // At four failures this reserves the fifth slot and must give it back.
        const step = await send(base, '/login', login('stepper'))
        assert.equal(step.body.code, 'MFA_REQUIRED', `after ${count}`)
        const user = await stored(fixtures, 'stepper')
        assert.equal(user.failedLoginAttempts, count)
        assert.equal(user.lockedUntil, null)
      }
    })
  })

  await t.test('operator reset, then a single re-enrolment', async () => {
    const operator = fixtures.operator
    const operatorKey = crypto.randomBytes(24).toString('base64url')
    const request = {
      email: fixtures.users['platform-admin'].email,
      operator,
      operatorKeyHash: hashPassword(operatorKey),
    }
    const account = login('platform-admin')
    await withApp(async (base) => {
      const before = await send(base, '/login', {
        ...account,
        totpCode: generateTotpCode(fixtures.platformSecret),
      })
      assert.equal(before.status, 200)

      await assert.rejects(
        resetMfa({ ...request, operatorKey: 'wrong-operator-key' }),
        /incorrect/,
      )
      assert.equal(await me(base, before.session), 200)

      const { enrolmentCode } = await resetMfa({ ...request, operatorKey })
      assert.equal(await me(base, before.session), 401)
      const bare = await send(base, '/login', account)
      assert.equal(bare.body.code, 'MFA_ENROLMENT_CODE_REQUIRED')
      assert.equal(bare.body.secret, undefined)

      const setup = await send(base, '/login', { ...account, enrolmentCode })
      assert.equal(setup.body.code, 'MFA_SETUP_REQUIRED')
      assert.equal(setup.session, undefined)
      const verified = await send(base, '/mfa/bootstrap/verify', {
        setupToken: setup.body.setupToken,
        code: generateTotpCode(setup.body.secret),
      })
      assert.equal(verified.status, 200)

      const reused = await send(base, '/login', { ...account, enrolmentCode })
      assert.equal(reused.body.code, 'MFA_REQUIRED')
      const after = await send(base, '/login', {
        ...account,
        totpCode: generateTotpCode(setup.body.secret),
      })
      assert.equal(after.status, 200)
    })
    const events = await AuditLogModel.find({
      actor: `operator:${operator}`,
    }).lean()
    assert.deepEqual(events.map((event) => event.action).sort(), [
      'mfa.reset.completed',
      'mfa.reset.denied',
      'mfa.reset.started',
    ])
  })
}

test('authentication security holds on a database', { skip }, async (t) => {
  await connectTestDatabase(TEST_DB_URI)
  try {
    await withRoleFixtures(DEFINITIONS, (fixtures) =>
      runSecurityScenarios(t, fixtures),
    )
  } finally {
    await mongoose.disconnect()
  }
})
