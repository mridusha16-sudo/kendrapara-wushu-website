import express from 'express'
import { createRateLimiter } from '../middleware/auth.js'
import { writeAuditEvent } from '../services/auditService.js'

export const MFA_RECOVERY_UNAVAILABLE =
  'Self-service authenticator recovery is not available. Contact the platform operator.'

// Email and password prove only the first factor, so they must not be able to
// replace the second. No recovery verification mechanism is approved yet, so
// these routes fail closed: no account lookup, no secret, no token, no session.
export function createMfaRecoveryRouter() {
  const router = express.Router()
  const recoveryLimiter = createRateLimiter({
    windowMs: 10 * 60 * 1000,
    max: 5,
    message: 'Too many recovery attempts. Try again later.',
  })

  router.post(
    ['/mfa/recover', '/mfa/recover/verify'],
    recoveryLimiter,
    async (req, res) => {
      await writeAuditEvent({
        actor: 'unknown',
        actorRole: 'visitor',
        action: 'mfa.recovery.blocked',
        outcome: 'failure',
        request: req,
      })
      res.status(403).json({ error: MFA_RECOVERY_UNAVAILABLE })
    },
  )

  return router
}
