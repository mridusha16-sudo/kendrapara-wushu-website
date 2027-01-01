// Pure checks of the test database guard. Nothing here opens a connection.
import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveTestDatabase } from './helpers/testDatabase.js'

const HOST = 'cluster0.abc12.mongodb.net'
const USER = 'kendrapara_test_runner'
const atlas = (database = 'kendrapara_test', host = HOST, query = '') =>
  `mongodb+srv://${USER}:placeholder@${host}/${database}${query}`
const atlasAs = (credentials) =>
  `mongodb+srv://${credentials}${HOST}/kendrapara_test`
const approved = (uri, extra = {}) => ({
  MONGODB_TEST_URI: uri,
  MONGODB_TEST_ATLAS_HOST: HOST,
  ...extra,
})

function assertRefused(environment, reason) {
  assert.throws(
    () => resolveTestDatabase(environment),
    (error) => {
      assert.match(error.message, reason)
      // Refusals must never echo credentials or the connection string.
      assert.doesNotMatch(
        error.message,
        /runner|placeholder|kendrapara_app|atlas_admin|mongodb\+srv:/,
      )
      return true
    },
  )
}

test('the approved Atlas test database is accepted', () => {
  for (const uri of [
    atlas(),
    atlas(undefined, HOST, '?retryWrites=true&w=majority&appName=Cluster0'),
    atlas(undefined, HOST.toUpperCase(), '?authSource=admin'),
  ]) {
    assert.deepEqual(resolveTestDatabase(approved(uri)), { uri, skip: false })
  }
})

test('Atlas is refused without an explicit host approval', () => {
  assertRefused({ MONGODB_TEST_URI: atlas() }, /has not approved/)
  assertRefused(
    approved(atlas(), { MONGODB_TEST_ATLAS_HOST: '  ' }),
    /has not approved/,
  )
  for (const host of [
    'localhost',
    'mongodb.net',
    `${HOST},other.mongodb.net`,
  ]) {
    assertRefused(
      approved(atlas(), { MONGODB_TEST_ATLAS_HOST: host }),
      /one Atlas hostname/,
    )
  }
})

test('other Atlas hosts are refused', () => {
  for (const host of [
    'cluster1.abc12.mongodb.net',
    `evil.${HOST}`,
    `${HOST}.example.com`,
    `${HOST}:27017`,
    'localhost',
    `other.mongodb.net,${HOST}`,
  ]) {
    assertRefused(
      approved(atlas(undefined, host)),
      /approved Atlas host|not a single-host/,
    )
  }
})

test('only the dedicated test user is accepted', () => {
  const uri = atlasAs(`${USER}:placeholder@`)
  assert.equal(resolveTestDatabase(approved(uri)).uri, uri)
  for (const credentials of [
    // Stand-ins for the application and Atlas admin accounts.
    'kendrapara_app:placeholder@',
    'atlas_admin:placeholder@',
    'admin:placeholder@',
    // Missing, look-alike and malformed usernames.
    '',
    '@',
    ':placeholder@',
    `${USER}2:placeholder@`,
    `${USER.toUpperCase()}:placeholder@`,
    `${USER}%20:placeholder@`,
    'kendrapara%5Ftest%5Frunner:placeholder@',
    `${USER}%00:placeholder@`,
    `x${USER}:placeholder@`,
    `${USER}@atlas_admin:placeholder@`,
  ]) {
    assertRefused(approved(atlasAs(credentials)), /dedicated test user/)
  }
})

test('production and other database names are refused', () => {
  for (const database of [
    'kendrapara',
    'production',
    'admin',
    'kendrapara_test2',
    'Kendrapara_Test',
    'other_test',
    'kendrapara_test/',
    '',
  ]) {
    assertRefused(approved(atlas(database)), /must be exactly/)
  }
})

test('local destructive tests are limited to kendrapara_test', () => {
  const uri = 'mongodb://127.0.0.1:27017/kendrapara_test'
  assert.deepEqual(resolveTestDatabase({ MONGODB_TEST_URI: uri }), {
    uri,
    skip: false,
  })
  for (const database of ['kwa_test', 'kendrapara-test', 'other_test']) {
    assertRefused(
      { MONGODB_TEST_URI: `mongodb://127.0.0.1:27017/${database}` },
      /must be exactly kendrapara_test/,
    )
  }
})

test('production mode and the application URI are refused', () => {
  assertRefused(approved(atlas(), { NODE_ENV: 'production' }), /NODE_ENV/)
  assertRefused(approved(atlas(), { MONGODB_URI: atlas() }), /matches/)
})

test('unsafe options, protocols and malformed URIs are refused', () => {
  for (const query of ['?tls=false', '?tlsInsecure=true', '?proxyHost=x']) {
    assertRefused(approved(atlas(undefined, HOST, query)), /connection option/)
  }
  assertRefused(
    approved(atlas().replace('mongodb+srv:', 'mongodb:')),
    /not local/,
  )
  assertRefused(approved('not a connection string'), /not a single-host/)
})

test('approving an Atlas host does not relax the local rules', () => {
  assertRefused(
    approved('mongodb://localhost:27017/kendrapara'),
    /must be exactly kendrapara_test/,
  )
  assertRefused(
    approved('mongodb://db.example.com/kendrapara_test'),
    /not local/,
  )
})
