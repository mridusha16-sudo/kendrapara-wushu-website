import assert from 'node:assert/strict'
import test from 'node:test'
import { getAchievements } from '../client/src/services/achievementsService.js'
import { getDojos } from '../client/src/services/dojosService.js'
import { getEvents } from '../client/src/services/eventsService.js'
import { getFaqs } from '../client/src/services/faqsService.js'
import { getGalleryAlbums } from '../client/src/services/galleryService.js'
import { getLiveUpdates, getNews } from '../client/src/services/newsService.js'
import { getSiteContent } from '../client/src/services/siteContentService.js'
import { getSponsorsAndPartnerships } from '../client/src/services/sponsorsService.js'
import { getTeachers } from '../client/src/services/teachersService.js'
import { getVideos } from '../client/src/services/videosService.js'

const unorderedRecords = [
  { id: 'later', visible: true, displayOrder: 2 },
  { id: 'hidden', visible: false, displayOrder: 0 },
  { id: 'first', visible: true, displayOrder: 1 },
]

const orderedIds = ['first', 'later']

test('record services return promises with visible records in display order', async () => {
  const serviceResults = await Promise.all([
    getNews(unorderedRecords),
    getEvents(unorderedRecords),
    getDojos(unorderedRecords),
    getVideos(unorderedRecords),
    getAchievements(unorderedRecords),
    getSponsorsAndPartnerships(unorderedRecords),
    getFaqs(unorderedRecords),
    getTeachers(unorderedRecords),
  ])

  for (const result of serviceResults) {
    assert.deepEqual(
      result.map((record) => record.id),
      orderedIds,
    )
  }
})

test('gallery service orders parent albums, sub-albums, and photos', async () => {
  const albums = [
    {
      id: 'later-album',
      visible: true,
      displayOrder: 2,
      subAlbums: [],
    },
    {
      id: 'first-album',
      visible: true,
      displayOrder: 1,
      subAlbums: [
        { id: 'later-sub-album', visible: true, displayOrder: 2 },
        { id: 'hidden-sub-album', visible: false, displayOrder: 0 },
        {
          id: 'first-sub-album',
          visible: true,
          displayOrder: 1,
          photos: [
            { id: 'later-photo', visible: true, displayOrder: 2 },
            { id: 'first-photo', visible: true, displayOrder: 1 },
          ],
        },
      ],
    },
    { id: 'hidden-album', visible: false, displayOrder: 0 },
  ]

  const result = await getGalleryAlbums(albums)

  assert.deepEqual(
    result.map((album) => album.id),
    ['first-album', 'later-album'],
  )
  assert.deepEqual(
    result[0].subAlbums.map((album) => album.id),
    ['first-sub-album', 'later-sub-album'],
  )
  assert.deepEqual(
    result[0].subAlbums[0].photos.map((photo) => photo.id),
    ['first-photo', 'later-photo'],
  )
})

test('live updates service combines sources in display order', async () => {
  const result = await getLiveUpdates({
    source: 'both',
    news: [
      {
        id: 'news-later',
        visible: true,
        displayOrder: 3,
        headline: 'Later news',
      },
      {
        id: 'news-hidden',
        visible: false,
        displayOrder: 0,
        headline: 'Hidden news',
      },
    ],
    announcements: [
      {
        id: 'announcement',
        visible: true,
        displayOrder: 1,
        heading: 'Announcement',
      },
    ],
    manualUpdates: [
      {
        id: 'manual',
        visible: true,
        displayOrder: 2,
        heading: 'Manual update',
      },
    ],
  })

  assert.deepEqual(
    result.map((item) => [item.id, item.sourceType]),
    [
      ['announcement', 'Announcement'],
      ['manual', 'Manual update'],
      ['news-news-later', 'News'],
    ],
  )
})

test('site content service returns copy, navigation, config, and enquiry types', async () => {
  const result = await getSiteContent()

  assert.deepEqual(result.enquiryTypes, [
    'Training',
    'Competition',
    'Partnership',
    'Other',
  ])
  assert.equal(result.content.hero.title, 'STRENGTH IN MOTION.')
  assert.deepEqual(
    result.content.sections.teachers.tiers.map(({ label }) => label),
    ['Lead Coach', 'Senior Coaches', 'Support Coaches'],
  )
  assert.equal(
    result.content.sections.location.directionsUrl,
    'https://www.google.com/maps/search/?api=1&query=Kendrapara+District+Wushu+Association',
  )
  assert.equal(
    result.navigation.primary.some((link) => link.id === 'gallery'),
    true,
  )
  assert.deepEqual(
    Object.keys(result.config).sort(),
    [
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
    ].sort(),
  )
  assert.equal(result.config.liveUpdatesSource, 'auto')
  assert.equal(result.config.newsDisplayLimit, Number.MAX_SAFE_INTEGER)
})

test('teacher service returns visible records in display order', async () => {
  const teachers = await getTeachers()

  assert.deepEqual(
    teachers.map(({ role }) => role),
    [
      'Head Coach',
      'Senior Taolu Coach',
      'Senior Sanda Coach',
      'Assistant Coach',
      'Strength Coach',
      'Athlete Trainer',
    ],
  )
  for (const teacher of teachers) {
    assert.equal(teacher.visible, true)
    assert.equal(typeof teacher.id, 'string')
    assert.equal(teacher.name, 'Name pending confirmation')
    assert.equal(teacher.specialty, 'Specialty pending confirmation')
    assert.equal(teacher.photo, null)
  }
})

test('content service functions return promises', () => {
  const results = [
    getNews(),
    getLiveUpdates(),
    getEvents(),
    getDojos(),
    getGalleryAlbums(),
    getVideos(),
    getAchievements(),
    getSponsorsAndPartnerships(),
    getFaqs(),
    getTeachers(),
    getSiteContent(),
  ]

  for (const result of results) {
    assert.equal(typeof result.then, 'function')
  }
})
