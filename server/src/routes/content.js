import express from 'express'
import {
  SponsorModel,
  HeroModel,
  AboutModel,
  DisciplinesModel,
  TrainingModel,
  ContactDetailsModel,
  FooterModel,
  PrivacyModel,
  TermsModel,
  NavbarLabelsModel,
  SettingsModel,
  DojoModel,
  EventModel,
  TeacherModel,
  NewsModel,
  AnnouncementModel,
  ManualUpdateModel,
  MedalModel,
  TestimonialModel,
  AlbumModel,
  SubAlbumModel,
  PhotographModel,
  VideoModel,
  FaqModel,
  EnquiryTypeModel,
  ContactMessageModel,
} from '../models/contentModels.js'
import { writeAuditEvent } from '../services/auditService.js'
import { createRateLimiter } from '../middleware/auth.js'

export function createContentRouter() {
  const router = express.Router()

  const withId = (doc) =>
    doc
      ? { ...doc, id: doc.id || (doc._id ? String(doc._id) : undefined) }
      : doc

  const single = (Model) => async (_req, res) => {
    const doc = await Model.findOne({ visible: true }).lean()
    res.json(withId(doc) || {})
  }

  const list = (Model) => async (_req, res) => {
    const items = await Model.find({ visible: true })
      .sort({ displayOrder: 1, _id: 1 })
      .lean()
    res.json({ items: items.map(withId) })
  }

  // Sponsors & Partnerships — one unified collection
  router.get('/sponsors', list(SponsorModel))

  // Single-content pages
  router.get('/hero', single(HeroModel))
  router.get('/about', single(AboutModel))
  router.get('/disciplines', single(DisciplinesModel))
  router.get('/training', single(TrainingModel))
  router.get('/contact-details', single(ContactDetailsModel))
  router.get('/footer', single(FooterModel))
  router.get('/privacy', single(PrivacyModel))
  router.get('/terms', single(TermsModel))
  router.get('/navbar-labels', single(NavbarLabelsModel))

  // Record collections
  router.get('/dojos', list(DojoModel))
  router.get('/events', list(EventModel))
  router.get('/teachers', list(TeacherModel))
  router.get('/news', list(NewsModel))
  router.get('/achievements', list(MedalModel))
  router.get('/faqs', list(FaqModel))
  router.get('/testimonials', list(TestimonialModel))
  router.get('/videos', list(VideoModel))

  // Gallery: parent albums → sub-albums → photographs
  router.get('/gallery', async (_req, res) => {
    const albums = await AlbumModel.find({ visible: true })
      .sort({ displayOrder: 1, _id: 1 })
      .lean()
    const subAlbums = await SubAlbumModel.find({ visible: true })
      .sort({ displayOrder: 1, _id: 1 })
      .lean()
    const photos = await PhotographModel.find({ visible: true })
      .sort({ displayOrder: 1, _id: 1 })
      .lean()

    const subByParent = new Map()
    for (const sub of subAlbums) {
      const key = String(sub.parentAlbumId)
      if (!subByParent.has(key)) subByParent.set(key, [])
      subByParent.get(key).push({ ...withId(sub), photos: [] })
    }
    const photoBySub = new Map()
    for (const photo of photos) {
      const key = String(photo.subAlbumId)
      if (!photoBySub.has(key)) photoBySub.set(key, [])
      photoBySub.get(key).push(withId(photo))
    }
    for (const subs of subByParent.values()) {
      for (const sub of subs) {
        sub.photos = photoBySub.get(String(sub._id)) || []
      }
    }
    const tree = albums.map((album) => ({
      ...withId(album),
      subAlbums: subByParent.get(String(album._id)) || [],
    }))
    res.json(tree)
  })

  // Live Updates: automatic (News + Announcements), manual, or both
  router.get('/live-updates', async (_req, res) => {
    const settings = await SettingsModel.findOne().lean()
    if (settings?.liveUpdatesVisible === false) return res.json([])
    const displayLimit = Math.max(
      0,
      Number.isFinite(settings?.liveUpdatesDisplayLimit)
        ? settings.liveUpdatesDisplayLimit
        : Number.MAX_SAFE_INTEGER,
    )
    const source = (settings && settings.liveUpdatesSource) || 'auto'

    const news = await NewsModel.find({ visible: true })
      .sort({ displayOrder: 1, _id: 1 })
      .lean()
    const announcements = await AnnouncementModel.find({ visible: true })
      .sort({ displayOrder: 1, _id: 1 })
      .lean()
    const manual = await ManualUpdateModel.find({ visible: true })
      .sort({ displayOrder: 1, _id: 1 })
      .lean()

    const automatic = [
      ...news.map((n) => ({
        id: `news-${n._id}`,
        heading: n.headline,
        shortDescription: n.shortDescription,
        sourceType: 'News',
        link: '#news',
        displayOrder: n.displayOrder,
        visible: true,
      })),
      ...announcements.map((a) => ({
        id: `announcement-${a._id}`,
        heading: a.heading,
        shortDescription: a.shortDescription,
        sourceType: 'Announcement',
        link: a.link || '#',
        displayOrder: a.displayOrder,
        visible: true,
      })),
    ].sort((a, b) => a.displayOrder - b.displayOrder)

    const manualItems = manual.map((m) => ({
      id: `manual-${m._id}`,
      heading: m.heading,
      shortDescription: m.shortDescription,
      sourceType: 'Manual update',
      link: m.link || '#',
      displayOrder: m.displayOrder,
      visible: true,
    }))

    let result = []
    if (source === 'auto') result = automatic
    else if (source === 'manual') result = manualItems
    else if (source === 'both')
      result = [...automatic, ...manualItems].sort(
        (a, b) => a.displayOrder - b.displayOrder,
      )

    res.json(result.slice(0, displayLimit))
  })

  // Contact form submission — visitor enquiries stored for the admin inbox.
  const contactLimiter = createRateLimiter({
    windowMs: 10 * 60 * 1000,
    max: 5,
    message: 'Too many contact submissions. Please try again later.',
  })
  router.post('/contact', contactLimiter, async (req, res) => {
    const {
      contactName,
      contactEmail,
      contactPhone,
      contactTopic,
      contactMessage,
    } = req.body || {}
    const errors = []
    if (
      typeof contactName !== 'string' ||
      contactName.trim().length < 2 ||
      contactName.trim().length > 120
    )
      errors.push('Name must be between 2 and 120 characters.')
    if (
      typeof contactEmail !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)
    )
      errors.push('A valid email address is required.')
    if (
      contactPhone &&
      typeof contactPhone === 'string' &&
      contactPhone.length > 20
    )
      errors.push('Phone number is too long.')
    if (typeof contactTopic !== 'string' || contactTopic.trim().length > 120)
      errors.push('Topic must be 120 characters or fewer.')
    if (
      typeof contactMessage !== 'string' ||
      contactMessage.trim().length < 5 ||
      contactMessage.length > 3000
    )
      errors.push('Message must be between 5 and 3000 characters.')
    if (errors.length) {
      res.status(400).json({ error: errors.join(' ') })
      return
    }
    try {
      await ContactMessageModel.create({
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim().toLowerCase(),
        contactPhone: (contactPhone || '').trim(),
        contactTopic: (contactTopic || '').trim(),
        contactMessage: contactMessage.trim(),
      })
      await writeAuditEvent({
        actor: contactEmail,
        actorRole: 'visitor',
        action: 'contact.message.created',
        targetType: 'contact-message',
        metadata: { topic: contactTopic || '' },
        request: req,
      })
      res.status(201).json({
        message:
          'Thank you. Your enquiry has been received by the association.',
      })
    } catch (error) {
      console.error('Contact submission failed:', error?.name || 'Error')
      res.status(500).json({ error: 'Unable to send your enquiry right now.' })
    }
  })

  // Site content aggregator for the visitor shell
  router.get('/site', async (_req, res) => {
    const [
      hero,
      about,
      disciplines,
      training,
      contact,
      footer,
      privacy,
      terms,
      navbar,
      settings,
      enquiryTypes,
    ] = await Promise.all([
      HeroModel.findOne({ visible: true }).lean(),
      AboutModel.findOne({ visible: true }).lean(),
      DisciplinesModel.findOne({ visible: true }).lean(),
      TrainingModel.findOne({ visible: true }).lean(),
      ContactDetailsModel.findOne({ visible: true }).lean(),
      FooterModel.findOne({ visible: true }).lean(),
      PrivacyModel.findOne({ visible: true }).lean(),
      TermsModel.findOne({ visible: true }).lean(),
      NavbarLabelsModel.findOne({ visible: true }).lean(),
      SettingsModel.findOne().lean(),
      EnquiryTypeModel.find({ visible: true })
        .sort({ displayOrder: 1, _id: 1 })
        .lean(),
    ])

    res.json({
      sections: {
        hero,
        about,
        disciplines,
        training,
        contact,
        footer,
        privacy,
        terms,
        navbar: navbar ? navbar.labels : {},
      },
      settings: settings || {},
      enquiryTypes,
    })
  })

  return router
}
