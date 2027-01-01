// Short-lived signed tickets bound to server-side state. A ticket stops working
// once any bound value changes, so no extra database field is needed.
import crypto from 'node:crypto'

export const ENROLMENT_CODE_TTL_MS = 15 * 60 * 1000
export const REPLACEMENT_TICKET_TTL_MS = 10 * 60 * 1000

function sign(purpose, bindings, expiresAt, key) {
  if (!key || String(key).length < 32) {
    throw new Error('MFA_ENCRYPTION_KEY must contain at least 32 characters.')
  }
  return crypto
    .createHmac('sha256', String(key))
    .update(JSON.stringify(['mfa-ticket', purpose, expiresAt, ...bindings]))
    .digest('hex')
    .slice(0, 32)
}

export function issueTicket(
  purpose,
  bindings,
  ttlMs,
  { now = Date.now(), key = process.env.MFA_ENCRYPTION_KEY } = {},
) {
  const expiresAt = now + ttlMs
  return `${expiresAt.toString(36)}.${sign(purpose, bindings, expiresAt, key)}`
}

export function verifyTicket(
  ticket,
  purpose,
  bindings,
  { now = Date.now(), key = process.env.MFA_ENCRYPTION_KEY } = {},
) {
  const [encodedExpiry, signature, extra] = String(ticket || '').split('.')
  const expiresAt = parseInt(encodedExpiry, 36)
  if (extra !== undefined || !signature || !(expiresAt > now)) return false
  const expected = Buffer.from(sign(purpose, bindings, expiresAt, key))
  const supplied = Buffer.from(signature)
  return (
    expected.length === supplied.length &&
    crypto.timingSafeEqual(expected, supplied)
  )
}
