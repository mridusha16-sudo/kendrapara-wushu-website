// Authenticator enrolment and replacement.
import express from 'express'
import { destroyUserSessions, requireAuth } from '../middleware/auth.js'
import { SessionModel, UserModel } from '../models/userRoleModel.js'
import { writeAuditEvent } from '../services/auditService.js'
import {
  clearAttempts,
  releaseAttempt,
  reserveAttempt,
  sendFailure,
} from '../services/loginAttempts.js'
import { requiresMfa } from '../utils/authPolicy.js'
import {
  decryptSecret,
  encryptSecret,
  generateTotpSecret,
  hashToken,
  verifyPassword,
  verifyTotp,
} from '../utils/crypto.js'
import {
  issueTicket,
  REPLACEMENT_TICKET_TTL_MS,
  verifyTicket,
} from '../utils/mfaTicket.js'

export function verifyStoredTotp(encrypted, code) {
  return Boolean(encrypted) && verifyTotp(decryptSecret(encrypted), code)
}

async function activatePendingSecret(user, request) {
  user.totpSecret = user.pendingTotpSecret
  user.pendingTotpSecret = null
  user.mfaEnabled = true
  await user.save()
  await destroyUserSessions(user.id)
  await writeAuditEvent({
    actor: user.email,
    actorRole: request.auth?.role || user.role,
    action: 'mfa.enabled',
    targetType: 'user',
    targetId: user.id,
    request,
  })
}

export function createMfaRouter({ totpLimiter }) {
  const router = express.Router()

  // First enrolment. The setup token is only issued after an operator's
  // enrolment code has been accepted at login.
  router.post('/mfa/bootstrap/verify', totpLimiter, async (req, res) => {
    const invalid = 'Invalid or expired setup session.'
    const challenge = await SessionModel.findOne({
      tokenHash: hashToken(String(req.body?.setupToken || '')),
      purpose: 'mfa-setup',
      expiresAt: { $gt: new Date() },
    })
    const user = challenge && (await UserModel.findById(challenge.userId))
    if (
      !user?.enabled ||
      !requiresMfa(user) ||
      user.mfaEnabled ||
      !user.pendingTotpSecret
    ) {
      res.status(400).json({ error: invalid })
      return
    }
    const attempt = await reserveAttempt(user)
    const code = String(req.body?.code || '')
    if (!attempt || !verifyStoredTotp(user.pendingTotpSecret, code)) {
      sendFailure(res, attempt, 400, invalid)
      return
    }
    await activatePendingSecret(user, req)
    await clearAttempts(user)
    res.json({ ok: true })
  })

  // Replacement needs the password and the current code, not just a session.
  router.post('/mfa/setup', requireAuth, totpLimiter, async (req, res) => {
    const user = await UserModel.findById(req.auth.userId)
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' })
      return
    }
    const attempt = await reserveAttempt(user)
    const password = String(req.body?.currentPassword || '')
    const verified =
      Boolean(attempt) &&
      verifyPassword(password, user.passwordHash) &&
      (!user.mfaEnabled ||
        verifyStoredTotp(user.totpSecret, String(req.body?.totpCode || '')))
    if (!verified) {
      await writeAuditEvent({
        actor: user.email,
        actorRole: req.auth.role,
        action: 'mfa.replacement.denied',
        outcome: 'failure',
        request: req,
      })
      sendFailure(res, attempt, 400, 'Password or authenticator code is wrong.')
      return
    }
    await releaseAttempt(user, attempt)
    const secret = generateTotpSecret()
    user.pendingTotpSecret = encryptSecret(secret)
    await user.save()
    const ticket = issueTicket(
      'replace',
      [user.id, req.auth.sessionId, user.pendingTotpSecret],
      REPLACEMENT_TICKET_TTL_MS,
    )
    res.json({ secret, ticket })
  })

  router.post('/mfa/verify', requireAuth, totpLimiter, async (req, res) => {
    const invalid = 'Invalid MFA code or no pending setup.'
    const user = await UserModel.findById(req.auth.userId)
    const bound = [user?.id, req.auth.sessionId, user?.pendingTotpSecret]
    if (
      !user?.pendingTotpSecret ||
      !verifyTicket(req.body?.ticket, 'replace', bound)
    ) {
      res.status(400).json({ error: invalid })
      return
    }
    const attempt = await reserveAttempt(user)
    const code = String(req.body?.code || '')
    if (!attempt || !verifyStoredTotp(user.pendingTotpSecret, code)) {
      sendFailure(res, attempt, 400, invalid)
      return
    }
    await releaseAttempt(user, attempt)
    await activatePendingSecret(user, req)
    res.json({ ok: true })
  })

  return router
}
