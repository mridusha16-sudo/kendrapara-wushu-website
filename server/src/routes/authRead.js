import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import { requirePermission } from '../middleware/permissions.js'
import { ContactMessageModel } from '../models/contentModels.js'
import { AuditLogModel } from '../models/auditLogModel.js'
import { UserModel } from '../models/userRoleModel.js'
import { writeAuditEvent } from '../services/auditService.js'

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function createAuthReadRouter() {
  const router = express.Router()

  router.get(
    '/messages',
    requireAuth,
    requirePermission('messages.view'),
    async (req, res) => {
      const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
      const query = {}
      if (typeof req.query.topic === 'string' && req.query.topic.trim()) {
        query.contactTopic = req.query.topic.trim().slice(0, 120)
      }
      if (typeof req.query.q === 'string' && req.query.q.trim()) {
        const value = escapeRegex(req.query.q.trim().slice(0, 100))
        query.$or = [
          { contactName: { $regex: value, $options: 'i' } },
          { contactEmail: { $regex: value, $options: 'i' } },
          { contactTopic: { $regex: value, $options: 'i' } },
          { contactMessage: { $regex: value, $options: 'i' } },
        ]
      }
      const [items, total] = await Promise.all([
        ContactMessageModel.find(query)
          .sort({ receivedAt: -1 })
          .skip((page - 1) * 20)
          .limit(20)
          .lean(),
        ContactMessageModel.countDocuments(query),
      ])
      res.json({
        items: items.map((item) => ({ ...item, id: String(item._id) })),
        page,
        pageSize: 20,
        total,
      })
    },
  )

  router.get(
    '/audit',
    requireAuth,
    requirePermission('audit.view'),
    async (req, res) => {
      const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
      const query = {}
      if (typeof req.query.action === 'string' && req.query.action.trim()) {
        query.action = {
          $regex: escapeRegex(req.query.action.trim().slice(0, 100)),
          $options: 'i',
        }
      }
      if (typeof req.query.q === 'string' && req.query.q.trim()) {
        const value = escapeRegex(req.query.q.trim().slice(0, 100))
        query.$or = [
          { actor: { $regex: value, $options: 'i' } },
          { action: { $regex: value, $options: 'i' } },
          { targetType: { $regex: value, $options: 'i' } },
          { targetId: { $regex: value, $options: 'i' } },
        ]
      }
      if (req.query.from || req.query.to) {
        const createdAt = {}
        if (req.query.from && !Number.isNaN(Date.parse(req.query.from))) {
          createdAt.$gte = new Date(req.query.from)
        }
        if (req.query.to && !Number.isNaN(Date.parse(req.query.to))) {
          createdAt.$lte = new Date(req.query.to)
        }
        if (Object.keys(createdAt).length) query.createdAt = createdAt
      }
      const [items, total] = await Promise.all([
        AuditLogModel.find(query)
          .sort({ createdAt: -1 })
          .skip((page - 1) * 20)
          .limit(20)
          .lean(),
        AuditLogModel.countDocuments(query),
      ])
      res.json({ items, page, pageSize: 20, total })
    },
  )

  router.delete(
    '/messages/:id',
    requireAuth,
    requirePermission('messages.delete'),
    async (req, res) => {
      const message = await ContactMessageModel.findById(req.params.id)
      if (!message) {
        res.status(404).json({ error: 'Message not found.' })
        return
      }
      await ContactMessageModel.deleteOne({ _id: message._id })
      const actor = await UserModel.findById(req.auth.userId)
      await writeAuditEvent({
        actor: actor?.email,
        actorRole: req.auth.role,
        action: 'contact.message.deleted',
        targetType: 'contact-message',
        targetId: message.id,
        request: req,
      })
      res.json({ ok: true })
    },
  )

  return router
}
