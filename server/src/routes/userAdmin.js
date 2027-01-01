import express from 'express'
import { destroyUserSessions, requireAuth } from '../middleware/auth.js'
import { requirePermission } from '../middleware/permissions.js'
import { PasswordResetTokenModel, UserModel } from '../models/userRoleModel.js'
import { writeAuditEvent } from '../services/auditService.js'
import { roleNamesFor } from '../services/rolePermissionService.js'
import { isPlatformAdmin } from '../utils/authPolicy.js'
import { hashPassword, isCommonPassword } from '../utils/crypto.js'
import { generateToken, hashToken } from '../utils/crypto.js'
import {
  checkDelegation,
  hasOverride,
  loadManagedUser,
  normaliseEmail,
  OVERRIDE_ERROR,
  parseRoles,
  publicUser,
  sendError,
  validEmail,
  withEffectivePermissions,
} from './userAdminHelpers.js'

async function createUser(req, res) {
  const actor = await UserModel.findById(req.auth.userId)
  if (!isPlatformAdmin(actor)) {
    return sendError(res, 403, 'Only Platform Admins can create users.')
  }
  const body = req.body || {}
  if (hasOverride(body)) return sendError(res, 400, OVERRIDE_ERROR)
  const roles = parseRoles(body)
  if (!roles.value) {
    return sendError(res, 400, roles.error || 'Select a role.')
  }
  const email = normaliseEmail(body.email)
  const fullName = String(body.fullName || '').trim()
  const setupByEmail = body.sendSetupEmail === true
  const sendSetupEmail = req.app.locals.sendAccountSetupEmail
  const password = setupByEmail
    ? generateToken(32)
    : String(body.password || '')
  if (!email || !fullName || (!password && !setupByEmail)) {
    return sendError(res, 400, 'Full name, email and password are required.')
  }
  if (setupByEmail && typeof sendSetupEmail !== 'function')
    return sendError(res, 503, 'Account setup email is not configured.')
  if (fullName.length > 100 || !validEmail(email)) {
    return sendError(res, 400, 'Enter a valid name and email address.')
  }
  if (password.length < 12 || isCommonPassword(password)) {
    return sendError(
      res,
      400,
      'Choose a password of at least 12 characters that is not commonly compromised.',
    )
  }
  const delegation = await checkDelegation(req.auth.permissions, roles.value)
  if (delegation.error) {
    return sendError(res, delegation.status, delegation.error)
  }
  if (await UserModel.findOne({ email })) {
    return sendError(res, 409, 'A user with this email already exists.')
  }
  const user = await UserModel.create({
    email,
    fullName,
    passwordHash: hashPassword(password),
    role: roles.value[0],
    roles: roles.value,
    enabled: body.enabled !== false,
  })
  if (setupByEmail) {
    const token = generateToken(32)
    const tokenHash = hashToken(token)
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000)
    try {
      await PasswordResetTokenModel.create({
        tokenHash,
        userId: user.id,
        expiresAt,
        purpose: 'account-setup',
      })
      await sendSetupEmail({ email, token, expiresAt })
    } catch (error) {
      await Promise.all([
        PasswordResetTokenModel.deleteOne({ tokenHash }),
        UserModel.deleteOne({ _id: user._id }),
      ])
      console.error(
        'Account setup email delivery failed:',
        error?.name || 'Error',
      )
      return sendError(res, 503, 'Account setup email could not be sent.')
    }
  }
  await writeAuditEvent({
    actor: actor.email,
    actorRole: req.auth.role,
    action: 'user.created',
    targetType: 'user',
    targetId: user.id,
    after: publicUser(user),
    request: req,
  })
  res.status(201).json({
    ...publicUser(user),
    effectivePermissions: delegation.permissions,
  })
}

// Shared by the general, roles-only and enabled-only update routes.
function updateUser(pickFields) {
  return async (req, res) => {
    const managed = await loadManagedUser(req, res)
    if (!managed) return
    const { actor, target } = managed
    if (hasOverride(req.body)) return sendError(res, 400, OVERRIDE_ERROR)
    const body = pickFields(req.body || {})
    if (!Object.keys(body).length) {
      return sendError(res, 400, 'No valid user fields were provided.')
    }
    const roles = parseRoles(body)
    if (roles.error) return sendError(res, 400, roles.error)

    const fullName =
      body.fullName === undefined
        ? target.fullName
        : String(body.fullName).trim()
    const email =
      body.email === undefined ? target.email : normaliseEmail(body.email)
    if (body.fullName !== undefined && (!fullName || fullName.length > 100)) {
      return sendError(res, 400, 'Full name must be 1 to 100 characters.')
    }
    if (email !== target.email) {
      if (!validEmail(email)) {
        return sendError(res, 400, 'Enter a valid email address.')
      }
      if (await UserModel.findOne({ email, _id: { $ne: target._id } })) {
        return sendError(res, 409, 'A user with this email already exists.')
      }
    }
    if (roles.value) {
      const delegation = await checkDelegation(
        req.auth.permissions,
        roles.value,
      )
      if (delegation.error) {
        return sendError(res, delegation.status, delegation.error)
      }
    }

    const before = publicUser(target)
    const rolesChanged =
      Boolean(roles.value) &&
      JSON.stringify(roles.value) !== JSON.stringify(roleNamesFor(target))
    target.fullName = fullName
    target.email = email
    if (roles.value) {
      target.roles = roles.value
      target.role = roles.value[0]
    }
    if (body.enabled !== undefined) target.enabled = body.enabled === true
    await target.save()
    if (rolesChanged || !target.enabled) await destroyUserSessions(target.id)
    await writeAuditEvent({
      actor: actor.email,
      actorRole: req.auth.role,
      action: rolesChanged ? 'user.roles.changed' : 'user.details.changed',
      targetType: 'user',
      targetId: target.id,
      before,
      after: publicUser(target),
      request: req,
    })
    const [updated] = await withEffectivePermissions([target])
    res.json(updated)
  }
}

async function deleteUser(req, res) {
  const managed = await loadManagedUser(req, res)
  if (!managed) return
  const { actor, target } = managed
  await UserModel.deleteOne({ _id: target._id })
  await destroyUserSessions(target.id)
  await PasswordResetTokenModel.deleteMany({ userId: target.id })
  await writeAuditEvent({
    actor: actor.email,
    actorRole: req.auth.role,
    action: 'user.deleted',
    targetType: 'user',
    targetId: target.id,
    before: publicUser(target),
    request: req,
  })
  res.json({ ok: true })
}

const only =
  (...keys) =>
  (body) =>
    Object.fromEntries(
      keys
        .filter((key) => body[key] !== undefined)
        .map((key) => [key, body[key]]),
    )

export function createUserAdminRouter() {
  const router = express.Router()
  const guard = [requireAuth, requirePermission('users.manage')]

  router.get('/users', ...guard, async (req, res) => {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const query = {}
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const value = req.query.q
        .trim()
        .slice(0, 100)
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      query.$or = [
        { fullName: { $regex: value, $options: 'i' } },
        { email: { $regex: value, $options: 'i' } },
      ]
    }
    const [list, total] = await Promise.all([
      UserModel.find(query)
        .select('fullName email role roles enabled isPlatformAdmin')
        .sort({ fullName: 1, email: 1 })
        .skip((page - 1) * 20)
        .limit(20)
        .lean(),
      UserModel.countDocuments(query),
    ])
    res.json({
      items: await withEffectivePermissions(list),
      page,
      pageSize: 20,
      total,
    })
  })
  router.post('/users', ...guard, createUser)
  router.patch(
    '/users/:id',
    ...guard,
    updateUser(only('fullName', 'email', 'roles', 'role', 'enabled')),
  )
  router.patch('/users/:id/roles', ...guard, updateUser(only('roles', 'role')))
  router.patch('/users/:id/enabled', ...guard, updateUser(only('enabled')))
  router.delete('/users/:id', ...guard, deleteUser)

  return router
}
