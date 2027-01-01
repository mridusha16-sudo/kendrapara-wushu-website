import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import { requirePermission } from '../middleware/permissions.js'
import * as models from '../models/contentModels.js'
import {
  validateContent,
  validateSingletonContent,
} from '../models/contentRules.js'
import {
  collections,
  contentSort,
  countChildren,
  escapeRegex,
  handleContentSaveError,
  logChange,
  pickFields,
  singletons,
  validateExternalFields,
  validateRelations,
  withId,
} from './contentAdminHelpers.js'

export function createContentAdminRouter() {
  const router = express.Router()

  for (const [key, config] of Object.entries(collections)) {
    const { Model, permission, search, filter } = config
    router.get(
      `/${key}`,
      requireAuth,
      requirePermission(`${permission}.view`),
      async (req, res) => {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
        const query = {}
        if (filter && typeof req.query[filter] === 'string')
          query[filter] = req.query[filter]
        if (typeof req.query.q === 'string' && req.query.q.trim()) {
          const value = escapeRegex(req.query.q.trim().slice(0, 100))
          query.$or = search.map((field) => ({
            [field]: { $regex: value, $options: 'i' },
          }))
        }
        const [items, total] = await Promise.all([
          Model.find(query)
            .sort(contentSort(Model, req.query.sortBy, req.query.sortDirection))
            .skip((page - 1) * 20)
            .limit(20)
            .lean(),
          Model.countDocuments(query),
        ])
        res.json({ items: items.map(withId), page, pageSize: 20, total })
      },
    )

    router.get(
      `/${key}/:id`,
      requireAuth,
      requirePermission(`${permission}.view`),
      async (req, res) => {
        const item = await Model.findById(req.params.id).lean()
        if (!item) return res.status(404).json({ error: 'Record not found.' })
        res.json(withId(item))
      },
    )

    router.post(
      `/${key}`,
      requireAuth,
      requirePermission(`${permission}.create`),
      async (req, res) => {
        const values = pickFields(Model, req.body)
        values.visible = true
        const relationError = await validateRelations(key, values)
        if (relationError) return res.status(400).json({ error: relationError })
        const item = new Model(values)
        const errors = validateContent(key, values, item, { creating: true })
        if (errors.length)
          return res.status(400).json({ error: errors.join(' ') })
        try {
          await item.validate()
          await validateExternalFields(item)
          await item.save()
        } catch (error) {
          return handleContentSaveError(error, res)
        }
        await logChange(
          req,
          'content.created',
          key,
          item.id,
          null,
          item.toObject(),
        )
        res.status(201).json(withId(item.toObject()))
      },
    )

    router.patch(
      `/${key}/:id`,
      requireAuth,
      requirePermission(`${permission}.edit`),
      async (req, res) => {
        const item = await Model.findById(req.params.id)
        if (!item) return res.status(404).json({ error: 'Record not found.' })
        const before = item.toObject()
        const values = pickFields(Model, req.body)
        Object.assign(item, values)
        const errors = validateContent(key, values, item, {})
        if (errors.length)
          return res.status(400).json({ error: errors.join(' ') })
        const relationError = await validateRelations(key, item)
        if (relationError) return res.status(400).json({ error: relationError })
        try {
          await item.validate()
          await validateExternalFields(item)
          await item.save()
        } catch (error) {
          return handleContentSaveError(error, res)
        }
        await logChange(
          req,
          'content.edited',
          key,
          item.id,
          before,
          item.toObject(),
        )
        res.json(withId(item.toObject()))
      },
    )

    router.patch(
      `/${key}/:id/visibility`,
      requireAuth,
      requirePermission(`${permission}.hide`),
      async (req, res) => {
        if (typeof req.body?.visible !== 'boolean') {
          return res
            .status(400)
            .json({ error: 'visible must be true or false.' })
        }
        const item = await Model.findById(req.params.id)
        if (!item) return res.status(404).json({ error: 'Record not found.' })
        item.visible = req.body.visible
        await item.save()
        await logChange(
          req,
          req.body.visible ? 'content.shown' : 'content.hidden',
          key,
          item.id,
          null,
          { visible: item.visible },
        )
        res.json({ id: item.id, visible: item.visible })
      },
    )

    router.delete(
      `/${key}/:id`,
      requireAuth,
      requirePermission(`${permission}.delete`),
      async (req, res) => {
        const item = await Model.findById(req.params.id)
        if (!item) return res.status(404).json({ error: 'Record not found.' })
        const childCount = await countChildren(key, item.id)
        if (childCount)
          return res.status(409).json({
            error: 'Move or remove child records before deleting this record.',
          })
        await Model.deleteOne({ _id: item._id })
        await logChange(
          req,
          'content.deleted',
          key,
          item.id,
          item.toObject(),
          null,
        )
        res.json({ ok: true })
      },
    )
  }

  router.get(
    '/settings',
    requireAuth,
    requirePermission('platform.settings'),
    async (req, res) => {
      res.json((await models.SettingsModel.findOne().lean()) || {})
    },
  )
  router.put(
    '/settings',
    requireAuth,
    requirePermission('platform.settings'),
    async (req, res) => {
      const Model = models.SettingsModel
      const current = await Model.findOne()
      const before = current?.toObject() || null
      const values = pickFields(Model, req.body)
      const settings = current || new Model()
      Object.assign(settings, values)
      try {
        await settings.validate()
        await settings.save()
      } catch (error) {
        return handleContentSaveError(error, res)
      }
      await logChange(
        req,
        'platform.settings.edited',
        'settings',
        settings.id,
        before,
        settings.toObject(),
      )
      res.json(withId(settings.toObject()))
    },
  )

  for (const [key, [Model, permission]] of Object.entries(singletons)) {
    router.get(
      `/single/${key}`,
      requireAuth,
      requirePermission(`${permission}.view`),
      async (req, res) => {
        res.json((await Model.findOne().lean()) || {})
      },
    )
    router.put(
      `/single/${key}`,
      requireAuth,
      requirePermission(`${permission}.edit`),
      async (req, res) => {
        const current = await Model.findOne()
        const before = current?.toObject() || null
        const record = current || new Model()
        const values = pickFields(Model, req.body)
        Object.assign(record, values)
        const errors = validateSingletonContent(key, values, record, {
          creating: !current,
        })
        if (errors.length)
          return res.status(400).json({ error: errors.join(' ') })
        try {
          await record.validate()
          await validateExternalFields(record)
          await record.save()
        } catch (error) {
          return handleContentSaveError(error, res)
        }
        await logChange(
          req,
          'content.edited',
          key,
          record.id,
          before,
          record.toObject(),
        )
        res.json(withId(record.toObject()))
      },
    )
  }

  return router
}
