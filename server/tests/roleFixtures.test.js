// Proves the fixtures cannot touch records they did not create. The models are
// replaced by an in-memory store; no database is contacted.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test, { mock } from 'node:test'
import mongoose from 'mongoose'
import { AuditLogModel } from '../src/models/auditLogModel.js'
import {
  RoleModel,
  SessionModel,
  UserModel,
} from '../src/models/userRoleModel.js'
import {
  connectTestDatabase,
  createRoleFixtures,
  withRoleFixtures,
} from './helpers/roleFixtures.js'

process.env.MFA_ENCRYPTION_KEY = 'test-only-mfa-encryption-key-0000000000'

const models = {
  roles: RoleModel,
  users: UserModel,
  sessions: SessionModel,
  auditlogs: AuditLogModel,
}
const definitions = {
  'platform-admin': ['users.manage'],
  Coach: ['events.view'],
}
// Same role names the application really uses, plus look-alike accounts.
const existing = () => ({
  roles: [
    { _id: 'r1', name: 'platform-admin', permissions: ['audit.view'] },
    { _id: 'r2', name: 'Coach', permissions: ['medals.view'] },
  ],
  users: [
    { _id: 'u1', email: 'role-test-coach@example.com', role: 'Coach' },
    { _id: 'u2', email: 'person@example.com', role: 'platform-admin' },
  ],
  sessions: [{ _id: 's1', userId: 'u2' }],
  auditlogs: [
    { _id: 'a1', actor: 'person@example.com' },
    { _id: 'a2', actor: 'operator:Real Operator' },
  ],
})

const FORBIDDEN = [
  'bulkWrite',
  'deleteOne',
  'findByIdAndDelete',
  'findByIdAndUpdate',
  'findOne',
  'findOneAndDelete',
  'findOneAndReplace',
  'findOneAndUpdate',
  'insertMany',
  'replaceOne',
  'updateMany',
  'updateOne',
]

function fakeDatabase(t) {
  const uri = process.env.MONGODB_TEST_URI
  const database = mongoose.connection.name
  process.env.MONGODB_TEST_URI = 'mongodb://127.0.0.1:27017/kendrapara_test'
  mongoose.connection.name = 'kendrapara_test'
  t.after(() => {
    if (uri === undefined) delete process.env.MONGODB_TEST_URI
    else process.env.MONGODB_TEST_URI = uri
    mongoose.connection.name = database
  })
  const data = existing()
  const forbidden = []
  const filters = []
  for (const [name, Model] of Object.entries(models)) {
    mock.method(Model, 'create', async (document) => {
      const clash = data[name].some((item) =>
        ['_id', 'name', 'email'].some(
          (key) => document[key] && String(item[key]) === String(document[key]),
        ),
      )
      if (clash) throw new Error('duplicate')
      data[name].push(document)
    })
    const deleteTarget = name === 'auditlogs' ? Model.collection : Model
    mock.method(deleteTarget, 'deleteMany', async (filter) => {
      filters.push(filter)
      const [[key, condition], ...others] = Object.entries(filter)
      assert.equal(others.length, 0)
      assert.ok(condition.$in.length > 0, 'deletion filters are never empty')
      const wanted = condition.$in.map(String)
      data[name] = data[name].filter(
        (item) => !wanted.includes(String(item[key])),
      )
    })
    for (const method of FORBIDDEN) {
      forbidden.push(mock.method(Model, method, async () => null))
    }
  }
  return {
    data,
    filters,
    assertUntouched() {
      assert.deepEqual(data, existing())
      for (const call of forbidden) assert.equal(call.mock.callCount(), 0)
    },
  }
}

// What the application writes while the checks run.
function writeLikeTheApp(data, fixtures) {
  const { _id, email } = fixtures.users.Coach
  data.sessions.push({ _id: 'test-session', userId: String(_id) })
  data.auditlogs.push({ _id: 'test-audit', actor: email })
  const actor = `operator:${fixtures.operator}`
  data.auditlogs.push({ _id: 'test-operator-audit', actor })
}

test('a run removes its own records and nothing else', async (t) => {
  t.after(() => mock.restoreAll())
  const database = fakeDatabase(t)
  await withRoleFixtures(definitions, async (fixtures) => {
    assert.equal(database.data.roles.length, 4)
    assert.equal(database.data.users.length, 4)
    writeLikeTheApp(database.data, fixtures)
  })
  assert.equal(database.filters.length, 4)
  database.assertUntouched()
})

test('cleanup still runs when a check fails', async (t) => {
  t.after(() => mock.restoreAll())
  const database = fakeDatabase(t)
  await assert.rejects(
    withRoleFixtures(definitions, async (fixtures) => {
      writeLikeTheApp(database.data, fixtures)
      throw new Error('check failed')
    }),
    /check failed/,
  )
  database.assertUntouched()
})

test('cleanup runs after a partly completed setup', async (t) => {
  t.after(() => mock.restoreAll())
  const database = fakeDatabase(t)
  const create = UserModel.create
  let calls = 0
  mock.method(UserModel, 'create', async (document) => {
    calls += 1
    if (calls === 2) throw new Error('connection lost')
    return create(document)
  })
  const run = mock.fn()
  await assert.rejects(withRoleFixtures(definitions, run), /connection lost/)
  assert.equal(run.mock.callCount(), 0)
  database.assertUntouched()
})

test('one failed deletion does not stop the others', async (t) => {
  t.after(() => mock.restoreAll())
  const database = fakeDatabase(t)
  mock.method(SessionModel, 'deleteMany', async () => {
    throw new Error('refused')
  })
  await assert.rejects(
    withRoleFixtures(definitions, async () => {}),
    /remove records prefixed rt-[0-9a-f]{16}/,
  )
  database.assertUntouched()
})

test('every run has its own names, ids and password', () => {
  const runs = [
    createRoleFixtures(definitions),
    createRoleFixtures(definitions),
  ]
  const values = runs.flatMap((run) => [
    run.runId,
    run.password,
    ...Object.values(run.roles).flatMap((r) => [r.name, String(r._id)]),
    ...Object.values(run.users).flatMap((u) => [u.email, String(u._id)]),
  ])
  assert.equal(new Set(values).size, values.length)
  for (const run of runs) {
    for (const role of Object.values(run.roles)) {
      assert.ok(role.name.startsWith(`rt-${run.runId}-`))
      assert.ok(role.name.length <= 50)
    }
  }
  assert.throws(() => createRoleFixtures({}))
})

test('fixture cleanup refuses an unapproved database', async (t) => {
  const uri = process.env.MONGODB_TEST_URI
  t.after(() => {
    if (uri === undefined) delete process.env.MONGODB_TEST_URI
    else process.env.MONGODB_TEST_URI = uri
  })
  delete process.env.MONGODB_TEST_URI
  await assert.rejects(
    createRoleFixtures(definitions).cleanup(),
    /Refusing fixture cleanup/,
  )
})

test('the connection disables creation and checks the name', async (t) => {
  const original = mongoose.connection.name
  t.after(() => {
    mongoose.connection.name = original
    mock.restoreAll()
  })
  let connected = 'kendrapara_test'
  const connect = mock.method(mongoose, 'connect', async () => {
    mongoose.connection.name = connected
  })
  const disconnect = mock.method(mongoose, 'disconnect', async () => {})
  const uri = 'mongodb://127.0.0.1:27017/kendrapara_test'

  await connectTestDatabase(uri)
  const options = connect.mock.calls[0].arguments[1]
  assert.equal(options.autoIndex, false)
  assert.equal(options.autoCreate, false)
  assert.equal(mongoose.get('autoIndex'), false)
  assert.equal(mongoose.get('autoCreate'), false)
  assert.equal(disconnect.mock.callCount(), 0)

  connected = 'kendrapara'
  await assert.rejects(connectTestDatabase(uri), /unexpected database/)
  assert.equal(disconnect.mock.callCount(), 1)
})

test('the role tests contain no broad or upserting writes', async () => {
  const source = await readFile(
    new URL('./rolePermissions.test.js', import.meta.url),
    'utf8',
  )
  assert.doesNotMatch(
    source,
    /deleteMany|deleteOne|upsert|findOneAnd|dropDatabase|connectDB|\.drop\(/,
  )
})
