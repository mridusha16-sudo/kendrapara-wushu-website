// Creates and stores the operator key hash used by the authenticator reset.
// The key and hash are never printed, and only a file named .env is written.
import {
  existsSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { basename } from 'node:path'
import { hashPassword, verifyPassword } from '../utils/crypto.js'

export const MIN_KEY_LENGTH = 16
const NAME = 'MFA_OPERATOR_KEY_HASH'

export function createOperatorKeyHash(key, confirmation) {
  if (key !== confirmation) {
    throw new Error('The two entries do not match. Nothing was saved.')
  }
  if (key.length < MIN_KEY_LENGTH) {
    throw new Error('The operator key is too short. Nothing was saved.')
  }
  // A terminal that does not paste on Ctrl+V sends a control character.
  if (/\p{Cc}/u.test(key)) {
    throw new Error('The key contains control characters. Nothing was saved.')
  }
  if (key !== key.trim()) {
    throw new Error('Remove spaces at either end. Nothing was saved.')
  }
  const hash = hashPassword(key)
  if (!verifyPassword(key, hash)) {
    throw new Error('The new hash failed verification. Nothing was saved.')
  }
  return hash
}

// Changes only the hash line, keeping every other byte of the text.
export function replaceHashLine(text, hash) {
  const line = new RegExp(`^[ \\t]*(export[ \\t]+)?${NAME}[ \\t]*=.*$`, 'gm')
  const matches = text.match(line) || []
  if (matches.length > 1) {
    throw new Error(`${NAME} appears more than once. Nothing was saved.`)
  }
  // Function replacement, because the hash contains "$" characters.
  if (matches.length) return text.replace(line, () => `${NAME}=${hash}`)
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  const separator = !text || text.endsWith('\n') ? '' : eol
  return `${text}${separator}${NAME}=${hash}${eol}`
}

// Written beside the target and renamed, so it is never left half-written.
export function saveOperatorKeyHash(envPath, hash) {
  if (basename(envPath) !== '.env') {
    throw new Error('The operator key hash may only be written to .env.')
  }
  if (!existsSync(envPath)) throw new Error('server/.env does not exist.')
  const updated = replaceHashLine(readFileSync(envPath, 'utf8'), hash)
  const temporary = `${envPath}.new`
  try {
    writeFileSync(temporary, updated, { mode: 0o600 })
    renameSync(temporary, envPath)
  } finally {
    rmSync(temporary, { force: true })
  }
}

export async function replaceOperatorKey({ envPath, prompt }) {
  const key = await prompt(`New operator key (${MIN_KEY_LENGTH}+ characters): `)
  const confirmation = await prompt('Enter the same key again: ')
  saveOperatorKeyHash(envPath, createOperatorKeyHash(key, confirmation))
}
