import crypto from 'node:crypto'

const KEYLEN = 64
const SALTLEN = 16
const SCRYPT_OPTS = { N: 16384, r: 8, p: 1 }

export function hashPassword(password) {
  const salt = crypto.randomBytes(SALTLEN)
  const derived = crypto.scryptSync(password, salt, KEYLEN, SCRYPT_OPTS)
  return `scrypt$${salt.toString('hex')}$${derived.toString('hex')}`
}

export function verifyPassword(password, stored) {
  if (typeof stored !== 'string' || !stored.startsWith('scrypt$')) return false
  const [, saltHex, hashHex] = stored.split('$')
  const salt = Buffer.from(saltHex, 'hex')
  const hash = Buffer.from(hashHex, 'hex')
  const derived = crypto.scryptSync(password, salt, KEYLEN, SCRYPT_OPTS)
  return crypto.timingSafeEqual(hash, derived)
}

const COMMON_PASSWORDS = new Set([
  'password',
  'password123',
  '123456',
  '12345678',
  'qwerty',
  'letmein',
  'admin',
  'welcome',
  'iloveyou',
  'abc123',
])

export function isCommonPassword(password) {
  return COMMON_PASSWORDS.has(String(password).toLowerCase())
}

export function generateToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex')
}

export function generateTotpSecret() {
  return generateToken(20)
}

export function verifyTotp(secret, code) {
  const step = 30
  const now = Math.floor(Date.now() / 1000 / step)
  for (let i = -1; i <= 1; i++) {
    if (totpCode(secret, now + i) === String(code)) return true
  }
  return false
}

function totpCode(secret, counter) {
  const key = Buffer.from(secret, 'hex')
  const buf = Buffer.alloc(8)
  buf.writeBigInt64BE(BigInt(counter))
  const hmac = crypto.createHmac('sha1', key).update(buf).digest()
  const offset = hmac[hmac.length - 1] & 0x0f
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff)
  return String(binary % 1000000).padStart(6, '0')
}
