import express from 'express'
import {
  createRateLimiter,
  createSession,
  destroySession,
  destroyUserSessions,
  requireAuth,
} from '../middleware/auth.js'
import { createAuthAdminRouter } from './authAdmin.js'
import { createMfaRecoveryRouter } from './mfaRecoveryRouter.js'
import { createMfaRouter, verifyStoredTotp } from './mfaRoutes.js'
import { createPasswordRecoveryRouter } from './passwordRecovery.js'
import {
  PasswordResetTokenModel,
  SessionModel,
  UserModel,
} from '../models/userRoleModel.js'
import { writeAuditEvent } from '../services/auditService.js'
import {
  clearAttempts,
  releaseAttempt,
  reserveAttempt,
  sendFailure,
} from '../services/loginAttempts.js'
import { getEffectivePermissions } from '../services/rolePermissionService.js'
import {
  decryptSecret,
  generateToken,
  hashPassword,
  hashToken,
  isCommonPassword,
  verifyPassword,
} from '../utils/crypto.js'
import { verifyTicket } from '../utils/mfaTicket.js'
import {
  getLoginDecision,
  isLoginLocked,
  LOGIN_FAILURE_LIMIT,
  requiresMfa,
  RESET_TOKEN_TTL_MS,
  SESSION_ABSOLUTE_MS,
} from '../utils/authPolicy.js'
export function createAuthRouter() {
  const router = express.Router()
  const loginLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 30 })
  const totpLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 5 })
  const genericLoginError = 'Invalid email or password.'

  async function createSetupChallenge(user) {
    const token = generateToken(32)
    const now = Date.now()
    await SessionModel.create({
      tokenHash: hashToken(token),
      userId: String(user._id),
      permissions: [],
      createdAt: new Date(now),
      lastActive: new Date(now),
      expiresAt: new Date(now + RESET_TOKEN_TTL_MS),
      purpose: 'mfa-setup',
    })
    return token
  }

  router.post('/login', loginLimiter, async (req, res) => {
    const email = String(req.body?.email || '')
      .trim()
      .toLowerCase()
    const password = String(req.body?.password || '')
    const user = await UserModel.findOne({ email })
    const fail = async (state, status, error) => {
      await writeAuditEvent({
        actor: user?.email || email || 'unknown',
        actorRole: user?.roles?.join(', ') || user?.role || 'visitor',
        action: 'login.failed',
        outcome: 'failure',
        request: req,
      })
      if (!state || state.failedLoginAttempts >= LOGIN_FAILURE_LIMIT) {
        res.status(401).json({ error: genericLoginError })
      } else {
        sendFailure(res, state, status, error)
      }
    }
    if (!user?.enabled) {
      await fail({ failedLoginAttempts: 0 }, 401, genericLoginError)
      return
    }
    const attempt = isLoginLocked(user) ? null : await reserveAttempt(user)
    if (!attempt) {
      await fail(null, 401, genericLoginError)
      return
    }
    if (!verifyPassword(password, user.passwordHash)) {
      await fail(attempt, 401, genericLoginError)
      return
    }
    const enrolling = requiresMfa(user) && !user.mfaEnabled
    const code = String(
      (enrolling ? req.body?.enrolmentCode : req.body?.totpCode) || '',
    )
    if ((enrolling || user.mfaEnabled) && !code) {
      await releaseAttempt(user, attempt)
      res.status(403).json({
        code: enrolling ? 'MFA_ENROLMENT_CODE_REQUIRED' : 'MFA_REQUIRED',
      })
      return
    }
    if (enrolling) {
      const bound = [user.id, user.pendingTotpSecret]
      if (!user.pendingTotpSecret || !verifyTicket(code, 'enrol', bound)) {
        await fail(attempt, 401, 'Invalid or expired enrolment code.')
        return
      }
      await releaseAttempt(user, attempt)
      res.status(403).json({
        code: 'MFA_SETUP_REQUIRED',
        setupToken: await createSetupChallenge(user),
        secret: decryptSecret(user.pendingTotpSecret),
      })
      return
    }
    const totpValid = user.mfaEnabled && verifyStoredTotp(user.totpSecret, code)
    const decision = getLoginDecision({
      // The lock was checked and this attempt reserved above.
      user: {
        enabled: true,
        mfaEnabled: user.mfaEnabled,
        isPlatformAdmin: user.isPlatformAdmin,
        role: user.role,
        roles: user.roles,
      },
      passwordValid: true,
      totpValid,
    })
    if (decision !== 'allowed') {
      await fail(attempt, 401, 'Invalid authenticator code.')
      return
    }
    await clearAttempts(user)
    const token = await createSession(
      String(user._id),
      await getEffectivePermissions(user),
    )
    await writeAuditEvent({
      actor: user.email,
      actorRole: user.roles?.join(', ') || user.role,
      action: 'login.succeeded',
      targetType: 'user',
      targetId: user.id,
      request: req,
    })
    res.cookie('session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: SESSION_ABSOLUTE_MS,
    })
    res.json({ ok: true })
  })
  router.post('/logout', requireAuth, async (req, res) => {
    const user = await UserModel.findById(req.auth.userId)
      .select('email')
      .lean()
    await destroySession(req.auth.sessionId)
    await writeAuditEvent({
      actor: user?.email,
      actorRole: req.auth.role,
      action: 'logout.succeeded',
      targetType: 'user',
      targetId: req.auth.userId,
      request: req,
    })
    res.clearCookie('session')
    res.json({ ok: true })
  })

  router.get('/me', requireAuth, async (req, res) => {
    const user = await UserModel.findById(req.auth.userId).lean()
    if (!user || !user.enabled) {
      res.status(401).json({ error: 'Authentication required.' })
      return
    }
    res.json({
      id: String(user._id),
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      roles: user.roles?.length ? user.roles : [user.role],
      permissions: req.auth.permissions,
    })
  })

  router.post('/change-password', requireAuth, async (req, res) => {
    const user = await UserModel.findById(req.auth.userId)
    const current = String(req.body?.currentPassword || '')
    const next = String(req.body?.newPassword || '')
    const attempt = user && (await reserveAttempt(user))
    if (!attempt || !verifyPassword(current, user.passwordHash)) {
      sendFailure(res, attempt, 400, 'Current password is incorrect.')
      return
    }
    await releaseAttempt(user, attempt)
    if (next.length < 12 || isCommonPassword(next)) {
      res.status(400).json({
        error:
          'Choose a password of at least 12 characters that is not commonly compromised.',
      })
      return
    }
    user.passwordHash = hashPassword(next)
    await user.save()
    await Promise.all([
      destroyUserSessions(user.id),
      PasswordResetTokenModel.deleteMany({ userId: user.id }),
    ])
    await writeAuditEvent({
      actor: user.email,
      actorRole: req.auth.role,
      action: 'password.changed',
      targetType: 'user',
      targetId: user.id,
      request: req,
    })
    res.json({ ok: true })
  })

  router.use(createMfaRouter({ totpLimiter }))
  router.use(createMfaRecoveryRouter())

  router.use(createAuthAdminRouter())
  router.use(createPasswordRecoveryRouter())

  return router
}
