// Database-free checks using dummy values and temporary files. The real
// server/.env is never read or written.
import assert from 'node:assert/strict'
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { mock } from 'node:test'
import dotenv from 'dotenv'
import {
  createOperatorKeyHash,
  replaceHashLine,
  replaceOperatorKey,
  saveOperatorKeyHash,
} from '../src/services/operatorKey.js'
import { verifyPassword } from '../src/utils/crypto.js'

const KEY = 'dummy operator key for tests'
const OTHERS = 'PORT=5000\r\nMFA_ENCRYPTION_KEY=dummy$value$&\r\n'
const AFTER = 'CLIENT_URL=http://localhost:5173\r\n'

function temporaryEnv(t, text, name = '.env') {
  const folder = mkdtempSync(join(tmpdir(), 'operator-key-'))
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  const path = join(folder, name)
  writeFileSync(path, text)
  return { folder, path }
}

const answers = (...values) => mock.fn(async () => values.shift())

test('two matching entries replace only the hash line', async (t) => {
  t.after(() => mock.restoreAll())
  const before = `${OTHERS}MFA_OPERATOR_KEY_HASH=old\r\n${AFTER}`
  const { folder, path } = temporaryEnv(t, before)
  const logs = ['log', 'error', 'warn', 'info'].map((method) =>
    mock.method(console, method, () => {}),
  )
  const prompt = answers(KEY, KEY)
  await replaceOperatorKey({ envPath: path, prompt })

  const after = readFileSync(path, 'utf8')
  const hash = dotenv.parse(after).MFA_OPERATOR_KEY_HASH
  assert.equal(verifyPassword(KEY, hash), true)
  assert.equal(after, `${OTHERS}MFA_OPERATOR_KEY_HASH=${hash}\r\n${AFTER}`)
  assert.ok(!after.includes(KEY))
  assert.equal(prompt.mock.callCount(), 2)
  for (const log of logs) assert.equal(log.mock.callCount(), 0)
  assert.deepEqual(readdirSync(folder), ['.env'])
})

test('rejected entries leave the file unchanged', async (t) => {
  const before = `${OTHERS}MFA_OPERATOR_KEY_HASH=old\r\n`
  const { folder, path } = temporaryEnv(t, before)
  for (const [entries, reason] of [
    [[KEY, `${KEY}x`], /do not match/],
    [['short', 'short'], /too short/],
    [[`${KEY}\u0016`, `${KEY}\u0016`], /control characters/],
    [[`${KEY} `, `${KEY} `], /spaces/],
  ]) {
    await assert.rejects(
      replaceOperatorKey({ envPath: path, prompt: answers(...entries) }),
      (error) => reason.test(error.message) && !error.message.includes(KEY),
    )
  }
  assert.equal(readFileSync(path, 'utf8'), before)
  assert.deepEqual(readdirSync(folder), ['.env'])
})

test('a missing line is added and duplicates are refused', () => {
  assert.equal(
    replaceHashLine('A=1', 'h$1'),
    'A=1\nMFA_OPERATOR_KEY_HASH=h$1\n',
  )
  assert.equal(
    replaceHashLine('# MFA_OPERATOR_KEY_HASH=x\nMFA_OPERATOR_KEY_HASH=\n', 'h'),
    '# MFA_OPERATOR_KEY_HASH=x\nMFA_OPERATOR_KEY_HASH=h\n',
  )
  assert.throws(
    () =>
      replaceHashLine(
        'MFA_OPERATOR_KEY_HASH=a\nMFA_OPERATOR_KEY_HASH=b\n',
        'h',
      ),
    /more than once/,
  )
})

test('only an existing file named .env can be written', (t) => {
  const hash = createOperatorKeyHash(KEY, KEY)
  const example = temporaryEnv(t, 'MFA_OPERATOR_KEY_HASH=\n', '.env.example')
  assert.throws(() => saveOperatorKeyHash(example.path, hash), /only be/)
  assert.equal(readFileSync(example.path, 'utf8'), 'MFA_OPERATOR_KEY_HASH=\n')
  assert.throws(
    () => saveOperatorKeyHash(join(example.folder, '.env'), hash),
    /does not exist/,
  )
})
