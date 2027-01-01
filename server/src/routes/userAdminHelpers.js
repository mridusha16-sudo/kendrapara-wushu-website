import { RoleModel, UserModel } from '../models/userRoleModel.js'
import {
  effectivePermissionsFor,
  roleNamesFor,
  unionPermissions,
} from '../services/rolePermissionService.js'
import {
  canDelegatePermissions,
  isPlatformAdmin,
  isPlatformAdminRoleName,
} from '../utils/authPolicy.js'

export function sendError(res, status, error) {
  res.status(status).json({ error })
}

export function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function normaliseEmail(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
}

// Individual overrides are not part of the CMS requirements.
export function hasOverride(body) {
  return body?.permissions !== undefined && body.permissions !== null
}

export const OVERRIDE_ERROR =
  'Individual permissions are not supported. Assign roles instead.'

export function parseRoles(body) {
  const raw = body?.roles ?? body?.role
  if (raw === undefined) return { missing: true }
  const names = [
    ...new Set(
      (Array.isArray(raw) ? raw : [raw]).filter(
        (item) => typeof item === 'string' && item,
      ),
    ),
  ]
  if (!names.length) return { error: 'Assign at least one role.' }
  if (names.some(isPlatformAdminRoleName)) {
    return { error: 'The platform-admin role cannot be assigned.' }
  }
  return { value: names }
}

// Returns an error response unless every role exists and the actor holds all
// of the permissions those roles carry.
export async function checkDelegation(actorPermissions, names) {
  const roles = await RoleModel.find({ name: { $in: names } }).lean()
  if (roles.length !== names.length) {
    return { status: 400, error: 'One or more roles do not exist.' }
  }
  const permissions = unionPermissions(roles)
  if (!canDelegatePermissions(actorPermissions, permissions)) {
    return {
      status: 403,
      error: 'You cannot assign roles with permissions you do not hold.',
    }
  }
  return { permissions }
}

// Loads the actor and target of a change and applies the account protections.
export async function loadManagedUser(req, res) {
  const target = await UserModel.findById(req.params.id)
  const actor = await UserModel.findById(req.auth.userId)
  const refuse = (status, error) => {
    sendError(res, status, error)
    return null
  }
  if (!target) return refuse(404, 'User not found.')
  if (!isPlatformAdmin(actor)) {
    return refuse(403, 'Only Platform Admins can manage users.')
  }
  if (target.id === actor.id) {
    return refuse(403, 'You cannot change your own account here.')
  }
  if (isPlatformAdmin(target)) {
    return refuse(403, 'Platform Admin accounts cannot be changed here.')
  }
  return { actor, target }
}

export function publicUser(user) {
  return {
    id: String(user._id),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    roles: user.roles,
    enabled: user.enabled,
    isPlatformAdmin: user.isPlatformAdmin,
  }
}

export async function withEffectivePermissions(users) {
  const names = [...new Set(users.flatMap(roleNamesFor))]
  const roles = await RoleModel.find({ name: { $in: names } }).lean()
  return users.map((user) => ({
    ...publicUser(user),
    effectivePermissions: effectivePermissionsFor(
      user,
      roles.filter((role) => roleNamesFor(user).includes(role.name)),
    ),
  }))
}
