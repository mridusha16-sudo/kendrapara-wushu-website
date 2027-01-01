import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import { requirePermission } from '../middleware/permissions.js'
import { RoleModel, UserModel } from '../models/userRoleModel.js'
import { writeAuditEvent } from '../services/auditService.js'
import {
  canAssignRolePermissions,
  canDelegatePermissions,
  isPlatformAdminRoleName,
} from '../utils/authPolicy.js'

export function createAuthRolesRouter() {
  const router = express.Router()

  router.get(
    '/',
    requireAuth,
    requirePermission('roles.manage'),
    async (req, res) => {
      const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
      const query = {}
      if (typeof req.query.q === 'string' && req.query.q.trim()) {
        const value = req.query.q
          .trim()
          .slice(0, 100)
          .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        query.name = { $regex: value, $options: 'i' }
      }
      const [items, total] = await Promise.all([
        RoleModel.find(query)
          .sort({ name: 1 })
          .skip((page - 1) * 20)
          .limit(20)
          .lean(),
        RoleModel.countDocuments(query),
      ])
      res.json({
        items: items.map((role) => ({ ...role, id: String(role._id) })),
        page,
        pageSize: 20,
        total,
      })
    },
  )

  router.post(
    '/',
    requireAuth,
    requirePermission('roles.manage'),
    async (req, res) => {
      const actor = await UserModel.findById(req.auth.userId)
      const name = String(req.body?.name || '').trim()
      const description = String(req.body?.description || '').trim()
      const permissions = normalizePermissions(req.body?.permissions)
      if (!name || name.length > 50 || description.length > 250) {
        res.status(400).json({
          error: 'Role name and description exceed their allowed lengths.',
        })
        return
      }
      if (isPlatformAdminRoleName(name)) {
        res.status(403).json({ error: 'The Platform Admin role is reserved.' })
        return
      }
      if (!canAssignRolePermissions(name, permissions)) {
        res.status(403).json({
          error:
            'Platform-only permissions cannot be assigned to another role.',
        })
        return
      }
      if (!canDelegatePermissions(req.auth.permissions, permissions)) {
        res
          .status(403)
          .json({ error: 'You cannot assign permissions you do not hold.' })
        return
      }
      let role
      try {
        role = await RoleModel.create({ name, description, permissions })
      } catch (error) {
        if (error.code !== 11000 && error.name !== 'ValidationError')
          throw error
        return res
          .status(error.code === 11000 ? 409 : 400)
          .json({ error: 'Role could not be created.' })
      }
      await writeAuditEvent({
        actor: actor?.email,
        actorRole: req.auth.role,
        action: 'role.created',
        targetType: 'role',
        targetId: role.id,
        request: req,
      })
      res.status(201).json(role.toObject())
    },
  )

  router.put(
    '/:id',
    requireAuth,
    requirePermission('roles.manage'),
    async (req, res) => {
      const role = await RoleModel.findById(req.params.id)
      const actor = await UserModel.findById(req.auth.userId)
      if (!role) {
        res.status(404).json({ error: 'Role not found.' })
        return
      }
      if (
        isPlatformAdminRoleName(role.name) ||
        isPlatformAdminRoleName(req.body?.name)
      ) {
        res
          .status(403)
          .json({ error: 'The Platform Admin role cannot be changed here.' })
        return
      }
      const permissions = normalizePermissions(req.body?.permissions)
      const name = String(req.body?.name ?? role.name).trim()
      if (!canAssignRolePermissions(name, permissions)) {
        res.status(403).json({
          error:
            'Platform-only permissions cannot be assigned to another role.',
        })
        return
      }
      if (!canDelegatePermissions(req.auth.permissions, permissions)) {
        res
          .status(403)
          .json({ error: 'You cannot assign permissions you do not hold.' })
        return
      }
      const before = role.toObject()
      role.name = name
      role.description = String(
        req.body?.description ?? role.description,
      ).trim()
      role.permissions = permissions
      try {
        await role.validate()
        await role.save()
      } catch (error) {
        if (error.code !== 11000 && error.name !== 'ValidationError')
          throw error
        res
          .status(error.code === 11000 ? 409 : 400)
          .json({ error: 'Role could not be saved.' })
        return
      }
      await writeAuditEvent({
        actor: actor?.email,
        actorRole: req.auth.role,
        action: 'role.edited',
        targetType: 'role',
        targetId: role.id,
        before,
        after: role.toObject(),
        request: req,
      })
      res.json(role.toObject())
    },
  )

  router.delete(
    '/:id',
    requireAuth,
    requirePermission('roles.manage'),
    async (req, res) => {
      const role = await RoleModel.findById(req.params.id)
      const actor = await UserModel.findById(req.auth.userId)
      if (!role) {
        res.status(404).json({ error: 'Role not found.' })
        return
      }
      if (role.name === 'platform-admin') {
        res
          .status(403)
          .json({ error: 'The Platform Admin role cannot be deleted.' })
        return
      }
      const assignedUsers = await UserModel.countDocuments({
        $or: [{ role: role.name }, { roles: role.name }],
      })
      if (assignedUsers) {
        res
          .status(409)
          .json({ error: 'Reassign users before deleting this role.' })
        return
      }
      await RoleModel.deleteOne({ _id: role._id })
      await writeAuditEvent({
        actor: actor?.email,
        actorRole: req.auth.role,
        action: 'role.deleted',
        targetType: 'role',
        targetId: role.id,
        before: role.toObject(),
        request: req,
      })
      res.json({ ok: true })
    },
  )

  return router
}

function normalizePermissions(value) {
  return Array.isArray(value)
    ? [...new Set(value.filter((item) => typeof item === 'string'))]
    : []
}
