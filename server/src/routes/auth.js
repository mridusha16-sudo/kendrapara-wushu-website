import express from 'express'
import { createRateLimiter } from '../middleware/auth.js'
import {
  hashPassword,
  verifyPassword,
  generateToken,
  isCommonPassword,
  generateTotpSecret,
  verifyTotp,
} from '../utils/crypto.js'
import {
  createSession,
  destroySession,
  destroyUserSessions,
  requireAuth,
  getSession,
} from '../middleware/auth.js'
import { writeAuditEvent } from '../services/auditService.js'

const users = new Map()
const resetTokens = new Map()

export function seedPlatformAdmin(email, password) {
  if (!email || !password) return
  if (users.has(email)) return
  users.set(email, {
    email,
    passwordHash: hashPassword(password),
    role: 'platform-admin',
    mfaEnabled: false,
  })
}

const loginLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 5 })

const router = express.Router()

router.post('/login', loginLimiter, async (req, res) => {
  const email = String(req.body?.email || '')
    .trim()
    .toLowerCase()
  const password = String(req.body?.password || '')
  const user = users.get(email)
  if (!user || !verifyPassword(password, user.passwordHash)) {
    await writeAuditEvent({
      actor: email || 'unknown',
      action: 'login.failed',
      outcome: 'failure',
      metadata: { reason: 'invalid-credentials' },
    })
    res.status(401).json({ error: 'Invalid email or password.' })
    return
  }
  if (user.mfaEnabled) {
    const code = String(req.body?.totpCode || '')
    if (!verifyTotp(user.totpSecret, code)) {
      await writeAuditEvent({
        actor: email,
        action: 'login.failed',
        outcome: 'failure',
        metadata: { reason: 'invalid-mfa' },
      })
      res.status(401).json({ error: 'Invalid multi-factor code.' })
      return
    }
  }
  const token = createSession(user.email)
  res.cookie('session', token, { httpOnly: true, sameSite: 'strict' })
  res.json({ ok: true })
})

router.post('/logout', requireAuth, async (req, res) => {
  destroySession(req.auth.sessionId)
  res.clearCookie('session')
  res.json({ ok: true })
})

router.get('/me', requireAuth, async (req, res) => {
  const user = users.get(req.auth.userId)
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' })
    return
  }
  res.json({ email: user.email, role: user.role })
})

router.post('/change-password', requireAuth, async (req, res) => {
  const user = users.get(req.auth.userId)
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' })
    return
  }
  const current = String(req.body?.currentPassword || '')
  const next = String(req.body?.newPassword || '')
  if (!verifyPassword(current, user.passwordHash)) {
    res.status(400).json({ error: 'Current password is incorrect.' })
    return
  }
  if (next.length < 12) {
    res.status(400).json({ error: 'Password must be at least 12 characters.' })
    return
  }
  if (isCommonPassword(next)) {
    res.status(400).json({
      error: 'This password is too common. Choose a stronger password.',
    })
    return
  }
  user.passwordHash = hashPassword(next)
  destroyUserSessions(user.email)
  await writeAuditEvent({
    actor: user.email,
    action: 'password.changed',
    outcome: 'success',
  })
  res.json({ ok: true })
})

router.post('/request-reset', async (req, res) => {
  const email = String(req.body?.email || '')
    .trim()
    .toLowerCase()
  const user = users.get(email)
  if (user) {
    const token = generateToken(32)
    resetTokens.set(token, { email, expiresAt: Date.now() + 10 * 60 * 1000 })
  }
  res.json({ ok: true })
})

router.post('/reset-password', async (req, res) => {
  const token = String(req.body?.token || '')
  const entry = resetTokens.get(token)
  if (!entry || entry.expiresAt < Date.now()) {
    res.status(400).json({ error: 'Invalid or expired reset link.' })
    return
  }
  const next = String(req.body?.newPassword || '')
  if (next.length < 12) {
    res.status(400).json({ error: 'Password must be at least 12 characters.' })
    return
  }
  if (isCommonPassword(next)) {
    res.status(400).json({
      error: 'This password is too common. Choose a stronger password.',
    })
    return
  }
  const user = users.get(entry.email)
  if (!user) {
    res.status(400).json({ error: 'Invalid or expired reset link.' })
    return
  }
  user.passwordHash = hashPassword(next)
  resetTokens.delete(token)
  destroyUserSessions(user.email)
  await writeAuditEvent({
    actor: user.email,
    action: 'password.reset',
    outcome: 'success',
  })
  res.json({ ok: true })
})

router.post('/mfa/setup', requireAuth, async (req, res) => {
  const user = users.get(req.auth.userId)
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' })
    return
  }
  const secret = generateTotpSecret()
  user.pendingTotpSecret = secret
  res.json({ secret })
})

router.post('/mfa/verify', requireAuth, async (req, res) => {
  const user = users.get(req.auth.userId)
  if (!user || !user.pendingTotpSecret) {
    res.status(400).json({ error: 'No pending MFA setup.' })
    return
  }
  const code = String(req.body?.code || '')
  if (!verifyTotp(user.pendingTotpSecret, code)) {
    res.status(400).json({ error: 'Invalid MFA code.' })
    return
  }
  user.totpSecret = user.pendingTotpSecret
  user.mfaEnabled = true
  delete user.pendingTotpSecret
  await writeAuditEvent({
    actor: user.email,
    action: 'mfa.enabled',
    outcome: 'success',
  })
  res.json({ ok: true })
})

export { users, resetTokens }
export default router
