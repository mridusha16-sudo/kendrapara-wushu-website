import crypto from 'node:crypto'

const KEYLEN = 64
const SALTLEN = 16
const SCRYPT_OPTS = { N: 16384, r: 8, p: 1 }

const COMPROMISED_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  'password1234',
  '123456',
  '1234567',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty',
  'qwerty123',
  'qwertyuiop',
  '111111',
  '000000',
  'abc123',
  'abc123456',
  'iloveyou',
  'admin',
  'admin123',
  'letmein',
  'welcome',
  'welcome1',
  'monkey',
  'dragon',
  'sunshine',
  'princess',
  'football',
  'baseball',
  'trustno1',
  'master',
  'login',
  'passw0rd',
  'pass1234',
  'p@ssw0rd',
  'changeme',
  'secret',
  '123123',
  '654321',
  '987654321',
  '1q2w3e4r',
  '1qaz2wsx',
  'qazwsx',
  'asdfgh',
  'asdfghjkl',
  'zxcvbnm',
  'qwerty1',
  'qwerty12',
  'qwerty1234',
  'qwerty2020',
  'qwerty2021',
  'qwerty2022',
  'qwerty2023',
  'qwerty2024',
  'qwerty2025',
  'qwerty2026',
  'password!',
  'password@1',
  'pass123',
  'pass12345',
  'welcome123',
  'adminadmin',
  'administrator',
  'root',
  'root123',
  'guest',
  'test123',
  'demo',
  'demo123',
  'whatever',
  'whatever1',
  'starwars',
  'starwars1',
  'superman',
  'batman',
  'pokemon',
  'michael',
  'jennifer',
  'jordan',
  'harley',
  'ranger',
  'mustang',
  'shadow',
  'killer',
  'thomas',
  'robert',
  'charlie',
  'jessica',
  'ashley',
  'daniel',
  'andrew',
  'matthew',
  'summer',
  'winter',
  'spring',
  'autumn',
  'welcomehome',
  'access',
  'accessdenied',
  'whatever123',
  'secret123',
  'love123',
  'football1',
  'baseball1',
  'iloveyou1',
  'qwe123',
  'asd123',
  '9876543210',
  '121212',
  '112233',
  '222222',
  '333333',
  '555555',
  '666666',
  '777777',
  '888888',
  '999999',
  'password2024',
  'password2025',
  'password2026',
])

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

export function isCommonPassword(password) {
  const input = String(password).trim().toLowerCase()
  const raw = input.replace(/[^a-z0-9]/g, '')
  const variants = [
    raw,
    input
      .replaceAll('@', 'a')
      .replaceAll('$', 's')
      .replaceAll('0', 'o')
      .replaceAll('1', 'i')
      .replaceAll('3', 'e')
      .replaceAll('5', 's')
      .replaceAll('7', 't')
      .replace(/[^a-z0-9]/g, ''),
  ]
  return variants.some((normalized) =>
    [...COMPROMISED_PASSWORDS].some(
      (common) =>
        normalized === common ||
        (normalized.startsWith(common) &&
          /^\d{1,4}$/.test(normalized.slice(common.length))),
    ),
  )
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex')
}

export function encryptSecret(value, key = process.env.MFA_ENCRYPTION_KEY) {
  if (!key || String(key).length < 32) {
    throw new Error('MFA_ENCRYPTION_KEY must contain at least 32 characters.')
  }
  const encryptionKey = crypto.createHash('sha256').update(String(key)).digest()
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey, iv)
  const ciphertext = Buffer.concat([
    cipher.update(String(value), 'utf8'),
    cipher.final(),
  ])
  return `enc$${iv.toString('hex')}$${cipher.getAuthTag().toString('hex')}$${ciphertext.toString('hex')}`
}

export function decryptSecret(value, key = process.env.MFA_ENCRYPTION_KEY) {
  if (!key || String(key).length < 32 || typeof value !== 'string') {
    throw new Error('MFA encryption is not configured.')
  }
  const [, ivHex, tagHex, ciphertextHex] = value.split('$')
  if (!ivHex || !tagHex || !ciphertextHex) {
    throw new Error('Stored MFA secret is invalid.')
  }
  const encryptionKey = crypto.createHash('sha256').update(String(key)).digest()
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    encryptionKey,
    Buffer.from(ivHex, 'hex'),
  )
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'))
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextHex, 'hex')),
    decipher.final(),
  ]).toString('utf8')
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

function encodeBase32(buffer) {
  let bits = 0
  let value = 0
  let output = ''
  for (const byte of buffer) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31]
  }
  return output
}

export function generateToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex')
}

export function generateTotpSecret() {
  const secret = encodeBase32(crypto.randomBytes(20))
  return secret
}

export function verifyTotp(secret, code) {
  const step = 30
  const now = Math.floor(Date.now() / 1000 / step)
  for (let i = -1; i <= 1; i++) {
    if (totpCode(secret, now + i) === String(code)) return true
  }
  return false
}

export function generateTotpCode(secret) {
  const step = 30
  const now = Math.floor(Date.now() / 1000 / step)
  return totpCode(secret, now)
}

function decodeBase32(str) {
  let bits = 0
  let value = 0
  const output = []
  for (const char of str) {
    const idx = BASE32_ALPHABET.indexOf(char)
    if (idx === -1) throw new Error('Invalid base32 character')
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return Buffer.from(output)
}

function totpCode(secret, counter) {
  const key = decodeBase32(secret)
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
