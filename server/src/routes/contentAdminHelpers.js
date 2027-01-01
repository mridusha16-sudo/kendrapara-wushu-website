import * as models from '../models/contentModels.js'
import { UserModel } from '../models/userRoleModel.js'
import { writeAuditEvent } from '../services/auditService.js'

export const collections = {
  sponsors: {
    Model: models.SponsorModel,
    permission: 'sponsors',
    search: ['name'],
  },
  dojos: {
    Model: models.DojoModel,
    permission: 'dojos',
    search: ['name', 'area'],
  },
  events: {
    Model: models.EventModel,
    permission: 'events',
    search: ['title', 'venue'],
  },
  teachers: {
    Model: models.TeacherModel,
    permission: 'teachers',
    search: ['name'],
  },
  news: {
    Model: models.NewsModel,
    permission: 'news',
    search: ['headline', 'category'],
  },
  announcements: {
    Model: models.AnnouncementModel,
    permission: 'announcements',
    search: ['heading'],
  },
  updates: {
    Model: models.ManualUpdateModel,
    permission: 'updates',
    search: ['heading'],
  },
  medals: {
    Model: models.MedalModel,
    permission: 'medals',
    search: ['athleteName', 'competitionName'],
  },
  testimonials: {
    Model: models.TestimonialModel,
    permission: 'testimonials',
    search: ['authorName', 'quoteText'],
  },
  albums: { Model: models.AlbumModel, permission: 'albums', search: ['title'] },
  subalbums: {
    Model: models.SubAlbumModel,
    permission: 'subalbums',
    search: ['title'],
    filter: 'parentAlbumId',
  },
  photos: {
    Model: models.PhotographModel,
    permission: 'photos',
    search: ['caption'],
    filter: 'subAlbumId',
  },
  videos: {
    Model: models.VideoModel,
    permission: 'videos',
    search: ['title'],
    filter: 'category',
  },
  faqs: { Model: models.FaqModel, permission: 'faqs', search: ['question'] },
  enquirytypes: {
    Model: models.EnquiryTypeModel,
    permission: 'enquirytypes',
    search: ['name'],
  },
}

export const singletons = {
  hero: [models.HeroModel, 'hero'],
  about: [models.AboutModel, 'about'],
  disciplines: [models.DisciplinesModel, 'disciplines'],
  training: [models.TrainingModel, 'training'],
  contact: [models.ContactDetailsModel, 'contact'],
  footer: [models.FooterModel, 'footer'],
  privacy: [models.PrivacyModel, 'privacy'],
  terms: [models.TermsModel, 'terms'],
  navbar: [models.NavbarLabelsModel, 'navbar'],
}

export function pickFields(Model, values = {}) {
  const fields = Object.keys(Model.schema.paths).filter(
    (key) => !['_id', '__v', 'visible'].includes(key),
  )
  return Object.fromEntries(
    fields
      .filter((key) => Object.hasOwn(values, key))
      .map((key) => [key, values[key]]),
  )
}

export async function validateRelations(key, values) {
  if (
    key === 'subalbums' &&
    !(await models.AlbumModel.exists({ _id: values.parentAlbumId }))
  )
    return 'Parent album was not found.'
  if (
    key === 'photos' &&
    !(await models.SubAlbumModel.exists({ _id: values.subAlbumId }))
  )
    return 'Sub-album was not found.'
  return ''
}

export async function countChildren(key, id) {
  if (key === 'albums')
    return models.SubAlbumModel.countDocuments({ parentAlbumId: id })
  if (key === 'subalbums')
    return models.PhotographModel.countDocuments({ subAlbumId: id })
  return 0
}

class ContentInputError extends Error {}

export async function validateExternalFields(record) {
  if (record.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email))
    throw new ContentInputError('email must be a valid email address.')
  for (const field of [
    'websiteUrl',
    'link',
    'mapEmbedUrl',
    'directionsUrl',
    'registrationOrDetailsUrl',
  ]) {
    if (record[field] && !isHttpsUrl(record[field]))
      throw new ContentInputError(`${field} must use HTTPS.`)
  }
  if (
    record.socialLinks?.some(
      (link) => !link || !isHttpsUrl(String(link.url || '')),
    )
  )
    throw new ContentInputError('Every social link must use HTTPS.')
  if (record.videoUrl && !isYouTubeUrl(record.videoUrl))
    throw new ContentInputError(
      'videoUrl must be a supported YouTube video or Shorts link.',
    )
  for (const field of [
    'logo',
    'image',
    'imageUrl',
    'coverImage',
    'portraitImage',
    'photo',
    'thumbnail',
  ]) {
    if (record[field] && !isCloudinaryImageUrl(record[field]))
      throw new ContentInputError(
        `${field} must be an HTTPS Cloudinary image URL.`,
      )
  }
}

export function plainTextHtml(value) {
  return String(value || '')
    .split(/\r?\n/)
    .map((line) =>
      line
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;'),
    )
    .map((line) => `<p>${line}</p>`)
    .join('')
}

export async function logChange(
  req,
  action,
  targetType,
  targetId,
  before,
  after,
) {
  const actor = await UserModel.findById(req.auth.userId).select('email').lean()
  await writeAuditEvent({
    actor: actor?.email,
    actorRole: req.auth?.roles?.join(', ') || '',
    request: req,
    action,
    targetType,
    targetId,
    before,
    after,
  })
}

export function handleContentSaveError(error, res) {
  if (error?.code === 11000) {
    return res.status(409).json({ error: 'A matching record already exists.' })
  }
  if (error instanceof ContentInputError) {
    return res.status(400).json({ error: error.message })
  }
  if (error?.name === 'ValidationError') {
    const message = Object.values(error.errors)
      .map((item) => item.message)
      .join(' ')
    return res.status(400).json({ error: message })
  }
  throw error
}

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function contentSort(Model, field, direction) {
  const key = String(field || 'displayOrder')
  if (!Model.schema.path(key) || ['_id', '__v'].includes(key))
    return { displayOrder: 1, _id: 1 }
  return { [key]: direction === 'desc' ? -1 : 1, _id: 1 }
}

export function withId(item) {
  return { ...item, id: String(item._id) }
}

function isHttpsUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch {
    return false
  }
}

function isCloudinaryImageUrl(value) {
  try {
    const url = new URL(value)
    return (
      url.protocol === 'https:' &&
      url.hostname === 'res.cloudinary.com' &&
      /^\/[^/]+\/image\/upload\//.test(url.pathname) &&
      !url.username &&
      !url.password
    )
  } catch {
    return false
  }
}

function isYouTubeUrl(value) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password) return false
    const hosts = ['youtube.com', 'www.youtube.com', 'm.youtube.com']
    let videoId = ''
    if (hosts.includes(url.hostname)) {
      if (url.pathname === '/watch') videoId = url.searchParams.get('v') || ''
      else if (/^\/(shorts|embed)\//.test(url.pathname))
        videoId = url.pathname.split('/')[2] || ''
    } else if (url.hostname === 'youtu.be')
      videoId = url.pathname.split('/').filter(Boolean)[0] || ''
    else if (
      url.hostname === 'www.youtube-nocookie.com' &&
      url.pathname.startsWith('/embed/')
    )
      videoId = url.pathname.split('/')[2] || ''
    return /^[A-Za-z0-9_-]{11}$/.test(videoId)
  } catch {
    return false
  }
}
