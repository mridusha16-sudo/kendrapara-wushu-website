// Field rules from the CMS requirements. They are applied to what an admin
// submits, not to stored documents, so older incomplete records can still be
// read, hidden and deleted.
const SHORT = 120
const SUMMARY = 500
const LONG = 20000
const URL_LENGTH = 2048

export const TEXT_LIMITS = {
  ...Object.fromEntries(
    [
      'name',
      'title',
      'headline',
      'heading',
      'question',
      'authorName',
      'authorRole',
      'athleteName',
      'competitionName',
      'eventCategory',
      'eventType',
      'venue',
      'area',
      'roleTitle',
      'hierarchyLevel',
      'discipline',
      'category',
      'eyebrow',
      'overlayText',
      'storyHeading',
      'storyBadge',
      'storyCaption',
      'missionTitle',
      'visionTitle',
    ].map((field) => [field, SHORT]),
  ),
  ...Object.fromEntries(
    [
      'description',
      'shortDescription',
      'shortBio',
      'address',
      'timings',
      'contactNote',
      'caption',
      'imageAlt',
      'storyImageAlt',
      'coverImageAlt',
      'portraitImageAlt',
      'photoAlt',
    ].map((field) => [field, SUMMARY]),
  ),
  fullContent: LONG,
  fullDescription: LONG,
  body: LONG,
  missionDescription: LONG,
  visionDescription: LONG,
  answer: LONG,
  quoteText: LONG,
  ...Object.fromEntries(
    [
      'logo',
      'image',
      'imageUrl',
      'storyImage',
      'image',
      'coverImage',
      'portraitImage',
      'photo',
      'thumbnail',
      'websiteUrl',
      'link',
      'videoUrl',
      'registrationOrDetailsUrl',
    ].map((field) => [field, URL_LENGTH]),
  ),
}

// Images that need their own description. Sponsor logos use the name and
// gallery photographs use the caption.
export const ALT_FIELDS = {
  dojos: ['image', 'imageAlt'],
  events: ['coverImage', 'coverImageAlt'],
  teachers: ['portraitImage', 'portraitImageAlt'],
  news: ['coverImage', 'coverImageAlt'],
  medals: ['photo', 'photoAlt'],
  testimonials: ['portraitImage', 'portraitImageAlt'],
  albums: ['coverImage', 'coverImageAlt'],
  subalbums: ['coverImage', 'coverImageAlt'],
}

const DISCIPLINES = ['Taolu', 'Sanda']

export const COLLECTION_RULES = {
  sponsors: {
    required: ['name', 'logo', 'description', 'websiteUrl'],
  },
  dojos: {
    required: [
      'name',
      'area',
      'address',
      'timings',
      'disciplines',
      'contactNote',
      'image',
    ],
    choices: { disciplines: DISCIPLINES },
  },
  events: {
    required: ['title', 'shortDescription', 'startDate', 'venue'],
  },
  teachers: {
    required: ['name', 'roleTitle', 'hierarchyLevel', 'discipline'],
  },
  news: {
    required: [
      'headline',
      'shortDescription',
      'fullContent',
      'coverImage',
      'publicationDate',
      'category',
    ],
    choices: { category: ['Competition', 'Training', 'Association'] },
  },
  announcements: { required: ['heading', 'shortDescription'] },
  updates: { required: ['heading', 'shortDescription'] },
  medals: {
    required: [
      'athleteName',
      'competitionName',
      'competitionYear',
      'medalType',
      'discipline',
      'eventCategory',
    ],
    choices: {
      medalType: ['Gold', 'Silver', 'Bronze'],
      discipline: DISCIPLINES,
    },
  },
  testimonials: { required: ['quoteText', 'authorName'] },
  albums: { required: ['title', 'description', 'coverImage'] },
  subalbums: {
    required: ['parentAlbumId', 'title', 'description', 'coverImage'],
  },
  photos: { required: ['subAlbumId', 'caption', 'image'] },
  videos: {
    required: ['title', 'description', 'thumbnail', 'category', 'videoUrl'],
    choices: { category: ['Taolu', 'Sanda', 'Camps & Events'] },
  },
  faqs: { required: ['question', 'answer'] },
  enquirytypes: { required: ['name'] },
}

export const SINGLETON_RULES = {
  hero: { required: ['title'] },
  about: { required: ['title', 'body'] },
  disciplines: { required: ['title', 'items'] },
  training: { required: ['title', 'body'] },
  footer: { required: ['text'] },
  privacy: { required: ['title', 'body'] },
  terms: { required: ['title', 'body'] },
}

const SINGLETON_ALT_FIELDS = {
  hero: ['imageUrl', 'imageAlt'],
  about: ['storyImage', 'storyImageAlt'],
  training: ['image', 'imageAlt'],
}

const label = (field) =>
  field.replace(/[A-Z]/g, (char) => ` ${char.toLowerCase()}`)

const isBlank = (value) =>
  Array.isArray(value) ? !value.length : !String(value ?? '').trim()

// submitted: the fields in this request. record: the document after applying
// them. Returns a list of messages, empty when the request is acceptable.
export function validateContent(key, submitted, record, { creating = false }) {
  const rules = COLLECTION_RULES[key]
  if (!rules) return []
  const errors = []
  const checked = (field) => creating || Object.hasOwn(submitted, field)

  for (const field of rules.required) {
    if (checked(field) && isBlank(record[field])) {
      errors.push(`${label(field)} is required.`)
    }
  }
  const [image, alt] = ALT_FIELDS[key] || []
  if (image && (checked(image) || checked(alt))) {
    if (!isBlank(record[image]) && isBlank(record[alt])) {
      errors.push(`${label(alt)} is required to describe the image.`)
    }
  }
  for (const [field, limit] of Object.entries(TEXT_LIMITS)) {
    if (!Object.hasOwn(submitted, field)) continue
    if (String(submitted[field] ?? '').length > limit) {
      errors.push(`${label(field)} must be ${limit} characters or fewer.`)
    }
  }
  for (const [field, allowed] of Object.entries(rules.choices || {})) {
    if (!checked(field) || isBlank(record[field])) continue
    const values = [record[field]].flat()
    if (!values.every((value) => allowed.includes(value))) {
      errors.push(`${label(field)} must be one of: ${allowed.join(', ')}.`)
    }
  }
  if (checked('competitionYear') && !isBlank(record.competitionYear)) {
    const year = Number(record.competitionYear)
    if (!Number.isInteger(year) || year < 1900 || year > 2100) {
      errors.push('competition year must be a four-digit year.')
    }
  }
  return errors.map(
    (message) => message.charAt(0).toUpperCase() + message.slice(1),
  )
}

export function validateSingletonContent(
  key,
  submitted,
  record,
  { creating = false } = {},
) {
  const rules = SINGLETON_RULES[key]
  const errors = []
  const checked = (field) => creating || Object.hasOwn(submitted, field)
  for (const field of rules?.required || []) {
    if (checked(field) && isBlank(record[field]))
      errors.push(`${label(field)} is required.`)
  }
  for (const [field, limit] of Object.entries(TEXT_LIMITS)) {
    if (
      Object.hasOwn(submitted, field) &&
      typeof submitted[field] === 'string'
    ) {
      if (submitted[field].length > limit)
        errors.push(`${label(field)} must be ${limit} characters or fewer.`)
    }
  }
  const [image, alt] = SINGLETON_ALT_FIELDS[key] || []
  if (image && (checked(image) || checked(alt))) {
    if (!isBlank(record[image]) && isBlank(record[alt]))
      errors.push(`${label(alt)} is required to describe the image.`)
  }
  if (key === 'hero' && (creating || submitted.buttons?.length)) {
    const buttons = record.buttons
    if (
      !Array.isArray(buttons) ||
      buttons.length !== 2 ||
      !buttons.every(
        (button) =>
          button &&
          typeof button.label === 'string' &&
          button.label.trim() &&
          typeof button.link === 'string' &&
          button.link.trim(),
      )
    )
      errors.push(
        'Hero must contain two buttons with labels and section links.',
      )
  }
  if (
    key === 'hero' &&
    Object.hasOwn(submitted, 'slides') &&
    Array.isArray(record.slides) &&
    record.slides.length > 6
  )
    errors.push('Hero may contain no more than six slides.')
  if (key === 'disciplines' && Object.hasOwn(submitted, 'items')) {
    const items = record.items
    const legacyTextItems =
      !creating &&
      Array.isArray(items) &&
      items.every((item) => typeof item === 'string')
    if (
      !legacyTextItems &&
      (!Array.isArray(items) ||
        items.length > 8 ||
        !items.every(
          (item) =>
            item &&
            typeof item === 'object' &&
            typeof item.label === 'string' &&
            item.label.trim() &&
            typeof item.title === 'string' &&
            item.title.trim() &&
            typeof item.description === 'string' &&
            typeof item.image === 'string' &&
            typeof item.imageAlt === 'string' &&
            item.imageAlt.trim() &&
            typeof item.linkLabel === 'string' &&
            typeof item.link === 'string',
        ))
    )
      errors.push(
        'Discipline items must be structured cards with a title and description.',
      )
  }
  if (
    key === 'training' &&
    (creating || (Array.isArray(record.pillars) && record.pillars.length > 0))
  ) {
    if (
      !Array.isArray(record.pillars) ||
      record.pillars.length !== 4 ||
      !record.pillars.every((item) => typeof item === 'string' && item.trim())
    )
      errors.push('Training must contain four non-empty pillars.')
  }
  if (key === 'footer' && Object.hasOwn(submitted, 'groups')) {
    const groups = record.groups
    if (
      !Array.isArray(groups) ||
      !groups.every(
        (group) =>
          group &&
          typeof group.title === 'string' &&
          Array.isArray(group.links) &&
          group.links.every(
            (link) =>
              link &&
              typeof link.label === 'string' &&
              typeof link.id === 'string',
          ),
      )
    )
      errors.push('Footer groups need headings and labelled links.')
  }
  if (key === 'footer' && Object.hasOwn(submitted, 'socialLinks')) {
    const links = record.socialLinks
    if (
      !Array.isArray(links) ||
      !links.every(
        (link) =>
          link &&
          typeof link.label === 'string' &&
          typeof link.url === 'string' &&
          /^https:\/\//i.test(link.url),
      )
    )
      errors.push('Social links need labels and HTTPS URLs.')
  }
  return errors.map(
    (message) => message.charAt(0).toUpperCase() + message.slice(1),
  )
}
