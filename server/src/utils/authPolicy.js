export const LOGIN_FAILURE_LIMIT = 5
export const LOGIN_LOCK_MS = 10 * 60 * 1000
export const SESSION_IDLE_MS = 10 * 60 * 1000
export const SESSION_ABSOLUTE_MS = 8 * 60 * 60 * 1000
export const RESET_TOKEN_TTL_MS = 10 * 60 * 1000
export const MFA_RECOVERY_TOKEN_TTL_MS = 10 * 60 * 1000

export function isLoginLocked(user, now = Date.now()) {
  return Boolean(
    user?.lockedUntil && new Date(user.lockedUntil).getTime() > now,
  )
}

export function isPlatformAdmin(user) {
  return user?.isPlatformAdmin === true
}

export const PLATFORM_ADMIN_ROLE = 'platform-admin'
export const PLATFORM_ONLY_PERMISSIONS = new Set([
  'platform.settings',
  'users.manage',
  'roles.manage',
  'audit.view',
  'platform.admin.mfa',
])

export function isPlatformAdminRoleName(name) {
  return (
    String(name || '')
      .trim()
      .toLowerCase() === PLATFORM_ADMIN_ROLE
  )
}

// MFA applies to the flag and to the role name, so an account that holds the
// role without the flag cannot sign in with a password alone.
export function requiresMfa(user) {
  return (
    isPlatformAdmin(user) ||
    [user?.role, ...(user?.roles || [])].some(isPlatformAdminRoleName)
  )
}

export function getLoginDecision({
  user,
  passwordValid,
  totpValid,
  now = Date.now(),
}) {
  if (!user?.enabled) return 'invalid-credentials'
  if (isLoginLocked(user, now)) return 'locked'
  if (!passwordValid) return 'invalid-credentials'
  if (requiresMfa(user) && !user.mfaEnabled) return 'mfa-setup-required'
  if (user.mfaEnabled && !totpValid) return 'mfa-required'
  return 'allowed'
}

export function isResetTokenValid(entry, now = Date.now()) {
  return Boolean(entry?.expiresAt && new Date(entry.expiresAt).getTime() > now)
}

export function canDelegatePermissions(actorPermissions, targetPermissions) {
  const available = new Set(actorPermissions || [])
  return (targetPermissions || []).every((permission) =>
    available.has(permission),
  )
}

export function canAssignRolePermissions(roleName, permissions) {
  return (
    isPlatformAdminRoleName(roleName) ||
    !permissions.some((permission) => PLATFORM_ONLY_PERMISSIONS.has(permission))
  )
}

export function canDisablePlatformAdmin(activePlatformAdminCount) {
  return activePlatformAdminCount > 1
}
