// API: GET /api/admin/check-platform-admin-mfa-status
// Returns MFA status for platform admin (without exposing TOTP secret)
import express from 'express'
import { UserModel } from '../models/userRoleModel.js'
import { requireAuth } from '../middleware/auth.js'
import { requirePermission } from '../middleware/permissions.js'
import { writeAuditEvent } from '../services/auditService.js'
import { isPlatformAdmin } from '../utils/authPolicy.js'

export function createAdminMfaRouter() {
  const router = express.Router()

  // Check platform admin TOTP status using existing role permissions pattern
  router.get(
    '/check-platform-admin-mfa-status',
    requireAuth,
    requirePermission('platform.admin.mfa'),
    async (req, res) => {
      try {
        // Find the user by their auth session to avoid re-authentication
        const user = await UserModel.findById(req.auth.userId)
          .select('email role isPlatformAdmin mfaEnabled')
          .lean()

        if (!user) {
          return res.status(401).json({ error: 'User not found' })
        }
        if (!isPlatformAdmin(user)) {
          return res.status(403).json({
            error: 'You do not have permission to perform this action.',
          })
        }

        // Only return safe MFA status fields (no TOTP secret exposed)
        const mfaStatus = {
          isPlatformAdmin: user.isPlatformAdmin,
          mfaEnabled: user.mfaEnabled,
        }

        await writeAuditEvent({
          actor: user.email,
          actorRole: req.auth.role,
          action: 'admin-mfa-status.view',
          targetType: 'user',
          targetId: user._id,
          request: req,
        })

        res.json(mfaStatus)
      } catch (error) {
        console.error(
          'Error checking platform admin MFA status:',
          error?.name || 'Error',
        )
        return res.status(500).json({ error: 'Internal server error' })
      }
    },
  )

  return router
}
