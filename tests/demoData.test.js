import assert from 'node:assert/strict'
import test from 'node:test'
import {
  demoAnnouncementRecords,
  demoDojoRecords,
  demoEventRecords,
  demoFaqItems,
  demoGalleryAlbums,
  demoManualUpdateRecords,
  demoMedalRecords,
  demoNewsRecords,
  demoSponsorsAndPartnerships,
  demoTeacherRecords,
  demoVideoRecords,
} from '../client/src/data/demoData.js'
import { getCalendarDays } from '../client/src/utils/calendarDays.js'
import { getLiveUpdateItems } from '../client/src/utils/liveUpdates.js'
import { getMedalSummary } from '../client/src/utils/medalSummary.js'
import { orderedRecords } from '../client/src/utils/records.js'
import {
  formatDateRange,
  getEventDaysInMonth,
} from '../client/src/utils/dateRanges.js'
import { isYouTubeUrl } from '../client/src/utils/urls.js'
import { getAchievements } from '../client/src/services/achievementsService.js'
import { getDojos } from '../client/src/services/dojosService.js'
import { getEvents } from '../client/src/services/eventsService.js'
import { getFaqs } from '../client/src/services/faqsService.js'
import { getGalleryAlbums } from '../client/src/services/galleryService.js'
import { getLiveUpdates, getNews } from '../client/src/services/newsService.js'
import { getSiteContent } from '../client/src/services/siteContentService.js'
import { getSponsorsAndPartnerships } from '../client/src/services/sponsorsService.js'
import { getVideos } from '../client/src/services/videosService.js'

const recordLists = [
  demoNewsRecords,
  demoAnnouncementRecords,
  demoManualUpdateRecords,
  demoEventRecords,
  demoDojoRecords,
  demoMedalRecords,
  demoGalleryAlbums,
  demoVideoRecords,
  demoSponsorsAndPartnerships,
  demoFaqItems,
  demoTeacherRecords,
]

test('demo lists have three to six records and include a hidden record', () => {
  for (const records of recordLists) {
    assert.ok(records.length >= 3 && records.length <= 6)
    assert.equal(
      records.some((record) => record.visible === false),
      true,
    )
    assert.equal(
      records.every(
        (record) =>
          typeof record.id === 'string' &&
          typeof record.displayOrder === 'number' &&
          typeof record.visible === 'boolean',
      ),
      true,
    )
  }
})

test('demo records are explicitly fictional and exercise very long titles', () => {
  const demoText = recordLists
    .flat()
    .map((record) =>
      [
        record.headline,
        record.heading,
        record.title,
        record.name,
        record.question,
      ]
        .filter(Boolean)
        .join(' '),
    )
    .join(' ')

  assert.match(demoText, /DEMO ONLY|Demo /)
  assert.ok(demoNewsRecords[0].headline.length > 120)
})

test('one demo video uses a valid public Wushu YouTube URL', () => {
  assert.equal(isYouTubeUrl(demoVideoRecords[0].videoUrl), true)
  assert.match(demoVideoRecords[0].title, /^DEMO ONLY:/)
})

test('demo calendar data produces highlighted days in the expected month', () => {
  const { calendarDays, daysInMonth } = getCalendarDays(2026, 11)

  assert.equal(daysInMonth, 31)
  const overlappingDays = orderedRecords(demoEventRecords).flatMap((event) =>
    getEventDaysInMonth(event, 2026, 11),
  )
  assert.deepEqual(
    overlappingDays.filter((day) => calendarDays.includes(day)),
    [13, 19, 20, 21],
  )
})

test('every demo event has a formatted start date for its card', () => {
  for (const event of demoEventRecords.filter((record) => record.visible)) {
    assert.notEqual(
      formatDateRange(event.startDate, event.endDate, 'en-US'),
      '',
    )
  }
})

test('demo medal counting excludes hidden records', () => {
  const medals = orderedRecords(demoMedalRecords)

  assert.deepEqual(getMedalSummary(medals), {
    medalCounts: { Gold: 1, Silver: 1, Bronze: 1 },
    competitionSummaries: [
      {
        name: 'DEMO ONLY: Sample Meet Alpha',
        Gold: 1,
        Silver: 1,
        Bronze: 0,
      },
      {
        name: 'DEMO ONLY: Sample Meet Beta',
        Gold: 0,
        Silver: 0,
        Bronze: 1,
      },
    ],
  })
})

test('demo live updates combine visible news, announcements, and manual items', () => {
  const updates = getLiveUpdateItems('both', {
    newsRecords: demoNewsRecords,
    announcementRecords: demoAnnouncementRecords,
    manualUpdateRecords: demoManualUpdateRecords,
  })

  assert.equal(updates.length, 9)
  assert.equal(
    updates.some((item) => item.heading?.includes('Hidden')),
    false,
  )
  assert.equal(
    updates.some((item) => item.headline?.includes('Hidden')),
    false,
  )
  assert.equal(
    updates.some((item) => item.id.includes('hidden')),
    false,
  )
})

test('demo gallery has visible nested albums and photographs plus hidden entries', () => {
  const albums = orderedRecords(demoGalleryAlbums)

  assert.equal(albums.length, 3)
  const subAlbums = albums.flatMap((album) => orderedRecords(album.subAlbums))
  const photos = subAlbums.flatMap((album) => orderedRecords(album.photos))

  assert.ok(subAlbums.length >= 3)
  assert.ok(photos.length >= 3)
  for (const record of [...subAlbums, ...photos]) {
    assert.equal(typeof record.id, 'string')
    assert.equal(typeof record.displayOrder, 'number')
    assert.equal(typeof record.visible, 'boolean')
  }
  assert.equal(
    demoGalleryAlbums.some((album) =>
      album.subAlbums.some((subAlbum) => subAlbum.visible === false),
    ),
    true,
  )
  assert.equal(
    demoGalleryAlbums.some((album) =>
      album.subAlbums.some((subAlbum) =>
        subAlbum.photos.some((photo) => photo.visible === false),
      ),
    ),
    true,
  )
})

test('default production services do not return fictional demo records', async () => {
  const [
    news,
    updates,
    events,
    dojos,
    gallery,
    videos,
    medals,
    sponsors,
    faqs,
    site,
  ] = await Promise.all([
    getNews(),
    getLiveUpdates(),
    getEvents(),
    getDojos(),
    getGalleryAlbums(),
    getVideos(),
    getAchievements(),
    getSponsorsAndPartnerships(),
    getFaqs(),
    getSiteContent(),
  ])
  const records = [
    ...news,
    ...updates,
    ...events,
    ...dojos,
    ...gallery,
    ...videos,
    ...medals,
    ...sponsors,
    ...faqs,
    ...site.content.sections.teachers.records,
  ]

  assert.equal(
    records.some((record) => record.id.startsWith('demo-')),
    false,
  )
})
