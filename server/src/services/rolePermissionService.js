// CMS requirements Part E: effective permissions are the union of the
// permissions of the user's assigned roles. There are no per-user overrides.
import { RoleModel } from '../models/userRoleModel.js'
import {
  isPlatformAdmin,
  PLATFORM_ONLY_PERMISSIONS,
} from '../utils/authPolicy.js'

export function roleNamesFor(user) {
  return (user.roles?.length ? user.roles : [user.role]).filter(Boolean)
}

export function unionPermissions(roles) {
  return [...new Set(roles.flatMap((role) => role.permissions || []))]
}

export function effectivePermissionsFor(user, roles) {
  const permissions = unionPermissions(roles)
  return isPlatformAdmin(user)
    ? permissions
    : permissions.filter(
        (permission) => !PLATFORM_ONLY_PERMISSIONS.has(permission),
      )
}

export async function getEffectivePermissions(user) {
  const roles = await RoleModel.find({
    name: { $in: roleNamesFor(user) },
  }).lean()
  return effectivePermissionsFor(user, roles)
}
