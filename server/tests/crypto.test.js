import assert from 'node:assert/strict'
import test from 'node:test'
import {
  decryptSecret,
  encryptSecret,
  generateTotpCode,
  generateTotpSecret,
  isCommonPassword,
  verifyTotp,
} from '../src/utils/crypto.js'

test('TOTP secrets use 32 Base32 characters and verify generated codes', () => {
  const secret = generateTotpSecret()
  assert.match(secret, /^[A-Z2-7]{32}$/)
  assert.equal(verifyTotp(secret, generateTotpCode(secret)), true)
})

test('MFA secrets are encrypted and authenticated with the configured key', () => {
  const stored = encryptSecret(
    'totp-secret-value',
    'a-secure-encryption-key-of-32-bytes',
  )
  assert.notEqual(stored, 'totp-secret-value')
  assert.equal(
    decryptSecret(stored, 'a-secure-encryption-key-of-32-bytes'),
    'totp-secret-value',
  )
  assert.throws(() =>
    decryptSecret(stored, 'a-different-key-with-32-bytes-long'),
  )
})

test('compromised-password checks catch common passwords and simple variants', () => {
  assert.equal(isCommonPassword('Password123!'), true)
  assert.equal(isCommonPassword('P@ssw0rd'), true)
  assert.equal(isCommonPassword('A-long-unique-passphrase-2026'), false)
})
