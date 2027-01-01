// These tests simulate database updates; they do not execute MongoDB pipelines.
import assert from 'node:assert/strict'
import test, { mock } from 'node:test'
import {
  clearAttempts,
  releaseAttempt,
  reserveAttempt,
} from '../src/services/loginAttempts.js'
import { LOGIN_LOCK_MS } from '../src/utils/authPolicy.js'
import { makeUser, mockStore } from './helpers/accounts.js'

test('simulated reservations expire in a rolling window and lock for ten minutes', async (t) => {
  t.after(() => mock.restoreAll())
  const user = makeUser()
  mockStore([user])
  const start = 1_000_000
  for (let index = 0; index < 4; index += 1) {
    await reserveAttempt(user, start + index)
  }
  const afterWindow = await reserveAttempt(user, start + LOGIN_LOCK_MS)
  assert.equal(afterWindow.failedLoginAttempts, 4)
  const fifth = await reserveAttempt(user, start + LOGIN_LOCK_MS + 1)
  assert.equal(fifth.failedLoginAttempts, 4)
  const locked = await reserveAttempt(user, start + LOGIN_LOCK_MS + 2)
  assert.equal(locked.failedLoginAttempts, 4)
  const last = await reserveAttempt(user, start + LOGIN_LOCK_MS + 3)
  assert.equal(last.failedLoginAttempts, 4)
  const final = await reserveAttempt(user, start + LOGIN_LOCK_MS + 4)
  assert.equal(final.failedLoginAttempts, 5)
  assert.equal(final.lockedUntil.getTime(), start + 2 * LOGIN_LOCK_MS + 4)
  assert.equal(await reserveAttempt(user, start + LOGIN_LOCK_MS + 5), null)
  const expired = await reserveAttempt(user, start + 2 * LOGIN_LOCK_MS + 4)
  assert.equal(expired.failedLoginAttempts, 1)
})

test('simulated concurrent reservations cap attempts and release only their own', async (t) => {
  t.after(() => mock.restoreAll())
  const user = makeUser()
  mockStore([user])
  const now = 1_000_000
  const attempts = await Promise.all(
    Array.from({ length: 12 }, () => reserveAttempt(user, now)),
  )
  const reserved = attempts.filter(Boolean)
  assert.equal(reserved.length, 5)
  await releaseAttempt(user, reserved[0])
  assert.equal(user.failedLoginAttempts, 4)
  assert.equal(user.lockedUntil, null)
  await releaseAttempt(user, reserved[0])
  assert.equal(user.failedLoginAttempts, 4)
  await clearAttempts(user)
  assert.equal(user.failedLoginAttempts, 0)
  assert.deepEqual(user.loginAttemptReservations, [])
  assert.equal(user.lockedUntil, null)
})

test('simulated legacy counters are conservatively retained', async (t) => {
  t.after(() => mock.restoreAll())
  const user = makeUser({ failedLoginAttempts: 4 })
  mockStore([user])
  const attempt = await reserveAttempt(user, 1_000_000)
  assert.equal(attempt.failedLoginAttempts, 5)
  assert.ok(attempt.lockedUntil)
})
