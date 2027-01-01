import {
  isPlatformAdmin,
  isPlatformAdminRoleName,
  requiresMfa,
} from '../utils/authPolicy.js'

// Takes a projected user document that contains no secret values.
export function findAccountIssues(user) {
  const issues = []
  const holdsRole = [user.role, ...(user.roles || [])].some(
    isPlatformAdminRoleName,
  )
  if (holdsRole && !isPlatformAdmin(user)) {
    issues.push('platform-admin role without the Platform Admin flag')
  }
  if (isPlatformAdmin(user) && !holdsRole) {
    issues.push('Platform Admin flag without the platform-admin role')
  }
  if (
    isPlatformAdmin(user) &&
    user.roles?.length &&
    !user.roles.some(isPlatformAdminRoleName)
  ) {
    issues.push('roles list omits platform-admin, so permissions differ')
  }
  if (requiresMfa(user) && !user.mfaEnabled) issues.push('MFA not enrolled')
  if (user.mfaEnabled && !user.hasTotpSecret) {
    issues.push('MFA enabled without a stored secret')
  }
  if (user.hasPendingSecret) issues.push('pending authenticator secret')
  if (user.hasPermissionOverride) {
    issues.push('stored permission override (now ignored)')
  }
  return issues
}
