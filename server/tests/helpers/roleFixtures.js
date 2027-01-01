// Isolated records for the database-backed role tests. Each run creates its
// own roles and users and deletes only those, by captured id or exact email.
// Nothing here upserts, updates by name or creates collections and indexes.
import crypto from 'node:crypto'
import mongoose from 'mongoose'
import { configureMongoDBDNS } from '../../src/config/db.js'
import { AuditLogModel } from '../../src/models/auditLogModel.js'
import {
  RoleModel,
  SessionModel,
  UserModel,
} from '../../src/models/userRoleModel.js'
import {
  encryptSecret,
  generateTotpSecret,
  hashPassword,
} from '../../src/utils/crypto.js'
import { resolveTestDatabase } from './testDatabase.js'

const PLATFORM = 'platform-admin'

export async function connectTestDatabase(uri) {
  const options = { autoIndex: false, autoCreate: false }
  mongoose.set('autoIndex', false)
  mongoose.set('autoCreate', false)
  configureMongoDBDNS()
  try {
    await mongoose.connect(uri, {
      ...options,
      serverSelectionTimeoutMS: 10000,
    })
  } catch (error) {
    // Driver messages can name hosts or users, so only the type is reported.
    throw new Error(`Test database connection failed (${error.name}).`)
  }
  // Checked before the first write.
  const expected = new URL(uri).pathname.slice(1)
  if (mongoose.connection.name !== expected) {
    await mongoose.disconnect()
    throw new Error('Connected to an unexpected database; nothing was written.')
  }
}

export function createRoleFixtures(definitions) {
  const keys = Object.keys(definitions)
  if (!keys.length) throw new Error('At least one role is required.')
  const runId = crypto.randomBytes(8).toString('hex')
  const prefix = `rt-${runId}`
  const password = crypto.randomBytes(24).toString('base64url')
  const platformSecret = generateTotpSecret()
  // Name given to the operator reset, so its audit entries can be removed.
  const operator = prefix
  const roles = {}
  const users = {}
  for (const key of keys) {
    const name = `${prefix}-${key.toLowerCase().replaceAll(' ', '-')}`
    // Ids are chosen here, so cleanup knows them even if a reply is lost.
    roles[key] = {
      _id: new mongoose.Types.ObjectId(),
      name,
      permissions: definitions[key],
    }
    users[key] = {
      _id: new mongoose.Types.ObjectId(),
      email: `${name}@example.com`,
      role: name,
    }
  }

  async function setup() {
    for (const role of Object.values(roles)) {
      await RoleModel.create({ ...role })
    }
    const passwordHash = hashPassword(password)
    for (const [key, user] of Object.entries(users)) {
      const platform = key === PLATFORM
      await UserModel.create({
        ...user,
        passwordHash,
        // The empty list reproduces the Platform Admin's production shape.
        roles: platform ? [] : [user.role],
        isPlatformAdmin: platform,
        mfaEnabled: platform,
        totpSecret: platform ? encryptSecret(platformSecret) : null,
      })
    }
  }

  async function cleanup() {
    const userIds = Object.values(users).map((user) => user._id)
    const actors = Object.values(users).map((user) => user.email)
    actors.push(`operator:${operator}`)
    const roleIds = Object.values(roles).map((role) => role._id)
    const { uri } = resolveTestDatabase()
    if (!uri || mongoose.connection.name !== 'kendrapara_test') {
      throw new Error(
        'Refusing fixture cleanup outside the approved test database.',
      )
    }
    const results = await Promise.allSettled([
      SessionModel.deleteMany({ userId: { $in: userIds.map(String) } }),
      AuditLogModel.collection.deleteMany({ actor: { $in: actors } }),
      UserModel.deleteMany({ _id: { $in: userIds } }),
      RoleModel.deleteMany({ _id: { $in: roleIds } }),
    ])
    if (results.some((result) => result.status === 'rejected')) {
      throw new Error(`Cleanup failed; remove records prefixed ${prefix}.`)
    }
  }

  return {
    runId,
    password,
    platformSecret,
    operator,
    roles,
    users,
    setup,
    cleanup,
  }
}

export async function withRoleFixtures(definitions, run) {
  const fixtures = createRoleFixtures(definitions)
  try {
    await fixtures.setup()
    await run(fixtures)
  } finally {
    await fixtures.cleanup()
  }
}
