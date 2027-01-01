import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import { hasPermission } from '../middleware/permissions.js'
import { uploadImage } from '../services/mediaAdapter.js'
import { UserModel } from '../models/userRoleModel.js'
import { writeAuditEvent } from '../services/auditService.js'

const mediaScopes = {
  sponsors: ['sponsors.create', 'sponsors.edit'],
  hero: ['hero.edit'],
  about: ['about.edit'],
  disciplines: ['disciplines.edit'],
  training: ['training.edit'],
  dojos: ['dojos.create', 'dojos.edit'],
  events: ['events.create', 'events.edit'],
  teachers: ['teachers.create', 'teachers.edit'],
  news: ['news.create', 'news.edit'],
  medals: ['medals.create', 'medals.edit'],
  testimonials: ['testimonials.create', 'testimonials.edit'],
  albums: ['albums.create', 'albums.edit'],
  subalbums: ['subalbums.create', 'subalbums.edit'],
  photos: ['photos.create', 'photos.edit'],
  videos: ['videos.create', 'videos.edit'],
  settings: ['platform.settings'],
}

const imageBody = express.raw({
  type: ['image/jpeg', 'image/png', 'image/webp'],
  limit: '5mb',
})

export function createMediaRouter() {
  const router = express.Router()
  router.post('/:scope', requireAuth, imageBody, async (req, res) => {
    const permissions = mediaScopes[req.params.scope]
    if (!permissions) {
      res.status(404).json({ error: 'Image upload scope not found.' })
      return
    }
    if (
      !permissions.some((permission) =>
        hasPermission(req.auth.permissions, permission),
      )
    ) {
      res.status(403).json({
        error: 'You do not have permission to upload for this section.',
      })
      return
    }
    let imageUrl
    try {
      imageUrl = await uploadImage(
        req.body,
        req.headers['content-type'],
        `kendrapara/${req.params.scope}`,
      )
    } catch (error) {
      if (![400, 502, 503].includes(error.status)) throw error
      if (error.status !== 400)
        console.error('Image upload failed:', error.status)
      return res.status(error.status).json({
        error:
          error.status === 400 ? error.message : 'Image upload is unavailable.',
      })
    }
    const actor = await UserModel.findById(req.auth.userId)
      .select('email')
      .lean()
    await writeAuditEvent({
      actor: actor?.email,
      actorRole: req.auth.role,
      action: 'media.uploaded',
      targetType: req.params.scope,
      targetId: imageUrl,
      request: req,
    })
    res.status(201).json({ imageUrl })
  })
  return router
}
