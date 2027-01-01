import express from 'express'
import { createRateLimiter, destroyUserSessions } from '../middleware/auth.js'
import { PasswordResetTokenModel, UserModel } from '../models/userRoleModel.js'
import { writeAuditEvent } from '../services/auditService.js'
import {
  generateToken,
  hashPassword,
  hashToken,
  isCommonPassword,
} from '../utils/crypto.js'
import { isResetTokenValid, RESET_TOKEN_TTL_MS } from '../utils/authPolicy.js'

export function createPasswordRecoveryRouter() {
  const router = express.Router()

  const requestLimiter = createRateLimiter({
    windowMs: 10 * 60 * 1000,
    max: 5,
  })
  const tokenLimiter = createRateLimiter({
    windowMs: 10 * 60 * 1000,
    max: 15,
    message: 'Too many password setup attempts. Try again later.',
  })

  router.post('/request-reset', requestLimiter, async (req, res) => {
    const email = String(req.body?.email || '')
      .trim()
      .toLowerCase()
    // No email provider is configured by default. Without a sender, no token
    // is created; the response stays generic either way.
    const sendResetEmail = req.app.locals.sendPasswordResetEmail
    const user =
      typeof sendResetEmail === 'function'
        ? await UserModel.findOne({ email, enabled: true })
        : null
    if (user) {
      const token = generateToken(32)
      const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS)
      await PasswordResetTokenModel.create({
        tokenHash: hashToken(token),
        userId: user.id,
        expiresAt,
      })
      try {
        await sendResetEmail({ email: user.email, token, expiresAt })
      } catch (error) {
        await PasswordResetTokenModel.deleteOne({ tokenHash: hashToken(token) })
        // Provider messages can echo the reset link, so log the type only.
        console.error(
          'Password reset email delivery failed:',
          error?.name || 'Error',
        )
      }
    }
    res.json({ ok: true })
  })

  router.post('/reset-password', tokenLimiter, async (req, res) => {
    const tokenHash = hashToken(String(req.body?.token || ''))
    const next = String(req.body?.newPassword || '')
    if (next.length < 12 || isCommonPassword(next)) {
      res
        .status(400)
        .json({ error: 'Choose a password that meets the requirements.' })
      return
    }
    const entry = await PasswordResetTokenModel.findOneAndDelete({
      tokenHash,
      expiresAt: { $gt: new Date() },
      $or: [{ purpose: 'password-reset' }, { purpose: { $exists: false } }],
    })
    if (!isResetTokenValid(entry)) {
      await writeAuditEvent({
        actor: 'unknown',
        actorRole: 'visitor',
        action: 'password.reset.failed',
        outcome: 'failure',
        request: req,
      })
      res.status(400).json({ error: 'Invalid or expired reset link.' })
      return
    }
    const user = await UserModel.findById(entry.userId)
    if (!user || !user.enabled) {
      res.status(400).json({ error: 'Invalid or expired reset link.' })
      return
    }
    user.passwordHash = hashPassword(next)
    // An emailed link must not reset the authenticator guessing counter.
    if (!user.mfaEnabled) {
      user.failedLoginAttempts = 0
      user.lockedUntil = null
      user.loginAttemptReservations = []
    }
    await user.save()
    await Promise.all([
      PasswordResetTokenModel.deleteMany({ userId: user.id }),
      destroyUserSessions(user.id),
    ])
    await writeAuditEvent({
      actor: user.email,
      actorRole: user.roles?.join(', ') || user.role,
      action: 'password.reset',
      targetType: 'user',
      targetId: user.id,
      request: req,
    })
    res.json({ ok: true })
  })

  router.post('/setup-account', tokenLimiter, async (req, res) => {
    const tokenHash = hashToken(String(req.body?.token || ''))
    const next = String(req.body?.newPassword || '')
    if (next.length < 12 || isCommonPassword(next)) {
      res
        .status(400)
        .json({ error: 'Choose a password that meets the requirements.' })
      return
    }
    const entry = await PasswordResetTokenModel.findOneAndDelete({
      tokenHash,
      purpose: 'account-setup',
      expiresAt: { $gt: new Date() },
    })
    if (!entry) {
      await writeAuditEvent({
        actor: 'unknown',
        actorRole: 'visitor',
        action: 'account.setup.failed',
        outcome: 'failure',
        request: req,
      })
      res.status(400).json({ error: 'Invalid or expired setup link.' })
      return
    }
    const user = await UserModel.findById(entry.userId)
    if (!user?.enabled) {
      res.status(400).json({ error: 'Invalid or expired setup link.' })
      return
    }
    user.passwordHash = hashPassword(next)
    user.failedLoginAttempts = 0
    user.lockedUntil = null
    user.loginAttemptReservations = []
    await user.save()
    await PasswordResetTokenModel.deleteMany({ userId: user.id })
    await destroyUserSessions(user.id)
    await writeAuditEvent({
      actor: user.email,
      actorRole: user.roles?.join(', ') || user.role,
      action: 'account.setup.completed',
      targetType: 'user',
      targetId: user.id,
      request: req,
    })
    res.json({ ok: true })
  })

  return router
}
