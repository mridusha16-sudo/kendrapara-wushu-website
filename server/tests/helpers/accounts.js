// In-memory stand-ins for the user and session models. No database is used.
// The attempt counter is a simulation; it does not execute the MongoDB pipeline.
import { mock } from 'node:test'
import { AuditLogModel } from '../../src/models/auditLogModel.js'
import {
  MfaRecoveryTokenModel,
  RoleModel,
  SessionModel,
  UserModel,
} from '../../src/models/userRoleModel.js'
import {
  LOGIN_FAILURE_LIMIT,
  LOGIN_LOCK_MS,
} from '../../src/utils/authPolicy.js'
import {
  encryptSecret,
  generateTotpSecret,
  hashPassword,
  hashToken,
} from '../../src/utils/crypto.js'

process.env.MFA_ENCRYPTION_KEY = 'test-only-mfa-encryption-key-0000000000'

export const PASSWORD = 'CorrectPassphrase2026!'
const passwordHash = hashPassword(PASSWORD)

export function makeUser(values = {}) {
  const secret = generateTotpSecret()
  return {
    id: 'u1',
    _id: 'u1',
    email: 'person@example.com',
    passwordHash,
    enabled: true,
    role: 'Coach',
    roles: [],
    isPlatformAdmin: false,
    mfaEnabled: true,
    totpSecret: encryptSecret(secret),
    pendingTotpSecret: null,
    failedLoginAttempts: 0,
    lockedUntil: null,
    plainSecret: secret,
    save: mock.fn(async () => {}),
    ...values,
  }
}

export function mockStore(users, roles = []) {
  mock.method(AuditLogModel, 'create', async (entry) => entry)
  const sessions = new Map()
  const byId = (id) => users.find((user) => user.id === String(id))
  const matching = (filter) =>
    roles.filter((role) => filter.name.$in.includes(role.name))

  mock.method(RoleModel, 'find', (filter) => ({
    lean: async () => matching(filter),
  }))
  mock.method(
    UserModel,
    'findOne',
    async ({ email }) => users.find((user) => user.email === email) || null,
  )
  mock.method(UserModel, 'findById', async (id) => byId(id) || null)
  mock.method(UserModel, 'findOneAndUpdate', async ({ _id }, pipeline) => {
    const user = byId(_id)
    const entry = pipeline[1].$set.loginAttemptReservations.$concatArrays[1][0]
    const now = entry.at.getTime()
    if (user.lockedUntil && user.lockedUntil.getTime() > now) return null
    const expired = user.lockedUntil && user.lockedUntil.getTime() <= now
    const legacy = Array.from(
      {
        length: Math.min(
          LOGIN_FAILURE_LIMIT - 1,
          user.failedLoginAttempts || 0,
        ),
      },
      (_, index) => ({ id: `legacy-${index}`, at: entry.at }),
    )
    const entries = expired ? [] : user.loginAttemptReservations || legacy
    user.loginAttemptReservations = entries.filter(
      (item) => item.at.getTime() > now - LOGIN_LOCK_MS,
    )
    user.loginAttemptReservations.push(entry)
    user.failedLoginAttempts = user.loginAttemptReservations.length
    user.lockedUntil =
      user.failedLoginAttempts >= LOGIN_FAILURE_LIMIT
        ? new Date(now + LOGIN_LOCK_MS)
        : null
    return { ...user }
  })
  mock.method(UserModel, 'updateOne', async (filter, update) => {
    const { _id } = filter
    const user = byId(_id)
    if (!Array.isArray(update)) return Object.assign(user, update)
    const id = filter['loginAttemptReservations.id']
    user.loginAttemptReservations = (
      user.loginAttemptReservations || []
    ).filter((entry) => entry.id !== id)
    user.failedLoginAttempts = user.loginAttemptReservations.length
    if (user.failedLoginAttempts < LOGIN_FAILURE_LIMIT) user.lockedUntil = null
  })

  const addSession = async (session) => {
    sessions.set(session.tokenHash, {
      purpose: 'session',
      _id: session.tokenHash,
      save: async () => {},
      ...session,
    })
  }
  mock.method(SessionModel, 'create', addSession)
  mock.method(SessionModel, 'findOne', async ({ tokenHash, purpose }) => {
    const session = sessions.get(tokenHash)
    return session?.purpose === purpose ? session : null
  })
  mock.method(SessionModel, 'deleteOne', async ({ _id }) => {
    sessions.delete(_id)
  })
  mock.method(SessionModel, 'deleteMany', async ({ userId }) => {
    for (const [key, session] of sessions) {
      if (session.userId === String(userId)) sessions.delete(key)
    }
  })
  mock.method(MfaRecoveryTokenModel, 'deleteMany', async () => {})

  return {
    sessions,
    signIn: (user, token = 'token') =>
      addSession({
        tokenHash: hashToken(token),
        userId: user.id,
        lastActive: new Date(),
      }),
  }
}
