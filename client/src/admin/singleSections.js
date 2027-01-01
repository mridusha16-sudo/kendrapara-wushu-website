export const singleSections = [
  {
    key: 'hero',
    label: 'Hero',
    permission: 'hero',
    fields: [
      'eyebrow',
      'title',
      'description',
      'imageUrl',
      'imageAlt',
      'buttons',
      'slides',
    ],
  },
  {
    key: 'about',
    label: 'About Us',
    permission: 'about',
    fields: [
      'eyebrow',
      'title',
      'body',
      'storyHeading',
      'storyImage',
      'storyImageAlt',
      'storyBadge',
      'storyCaption',
      'learnMoreLabel',
      'learnMoreLink',
      'missionTitle',
      'missionDescription',
      'visionTitle',
      'visionDescription',
    ],
  },
  {
    key: 'disciplines',
    label: 'Disciplines',
    permission: 'disciplines',
    fields: ['eyebrow', 'title', 'description', 'items'],
  },
  {
    key: 'training',
    label: 'Training & Development',
    permission: 'training',
    fields: [
      'eyebrow',
      'title',
      'body',
      'image',
      'imageAlt',
      'overlayText',
      'pillars',
    ],
  },
  {
    key: 'contact',
    label: 'Contact Details & Map',
    permission: 'contact',
    fields: [
      'description',
      'eyebrow',
      'title',
      'email',
      'location',
      'trainingHours',
      'venueAddress',
      'address',
      'phone',
      'mapEmbedUrl',
      'directionsUrl',
      'directionsLabel',
      'directionsNote',
      'mapKicker',
      'mapTitle',
      'mapDescription',
      'addressTitle',
      'addressPlaceholder',
      'mapToggleLabel',
    ],
  },
  {
    key: 'footer',
    label: 'Footer',
    permission: 'footer',
    fields: [
      'brand',
      'text',
      'description',
      'copyright',
      'groups',
      'socialLinks',
    ],
  },
  {
    key: 'privacy',
    label: 'Privacy Policy',
    permission: 'privacy',
    fields: ['eyebrow', 'title', 'body'],
  },
  {
    key: 'terms',
    label: 'Terms & Conditions',
    permission: 'terms',
    fields: ['eyebrow', 'title', 'body'],
  },
  {
    key: 'navbar',
    label: 'Navbar Labels',
    permission: 'navbar',
    fields: ['labels'],
  },
]

export const SETTINGS_FIELDS = [
  'logo',
  'theme',
  'fonts',
  'layout',
  'partnersSectionVisible',
  'partnersDisplayLimit',
  'dojosVisible',
  'newsDisplayLimit',
  'liveUpdatesVisible',
  'liveUpdatesSource',
  'liveUpdatesDisplayLimit',
  'achievementsDisplayLimit',
  'galleryDisplayLimit',
  'videosVisible',
]

// Fixed choices from the CMS requirements, per section.
const CHOICES = {
  dojos: { disciplines: ['Taolu', 'Sanda'] },
  news: { category: ['Competition', 'Training', 'Association'] },
  medals: {
    medalType: ['Gold', 'Silver', 'Bronze'],
    discipline: ['Taolu', 'Sanda'],
  },
  videos: { category: ['Taolu', 'Sanda', 'Camps & Events'] },
}

export function fieldChoices(section, name) {
  return CHOICES[section]?.[name] || null
}

export function fieldKind(name) {
  if (['startDate', 'endDate', 'publicationDate'].includes(name)) return 'date'
  if (['displayOrder', 'competitionYear'].includes(name)) return 'number'
  if (['featured'].includes(name)) return 'checkbox'
  if (
    [
      'fullContent',
      'shortDescription',
      'description',
      'body',
      'answer',
      'quoteText',
      'address',
      'venueAddress',
      'shortBio',
      'directionsNote',
      'mapDescription',
      'addressPlaceholder',
    ].includes(name)
  )
    return 'textarea'
  if (name === 'liveUpdatesSource') return 'select:auto,manual,both'
  if (name === 'visible') return 'checkbox'
  return 'text'
}
