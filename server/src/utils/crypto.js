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

export function generateToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex')
}
