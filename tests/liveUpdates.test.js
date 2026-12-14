import assert from 'node:assert/strict'
import test from 'node:test'
import { getLiveUpdateItems } from '../client/src/utils/liveUpdates.js'

const records = {
  newsRecords: [
    {
      id: 'news-later',
      visible: true,
      displayOrder: 3,
      headline: 'Later news',
      shortDescription: 'News details',
    },
    {
      id: 'news-hidden',
      visible: false,
      displayOrder: 0,
      headline: 'Hidden news',
    },
  ],
  announcementRecords: [
    {
      id: 'announcement',
      visible: true,
      displayOrder: 1,
      heading: 'Announcement',
    },
  ],
  manualUpdateRecords: [
    {
      id: 'manual',
      visible: true,
      displayOrder: 2,
      heading: 'Manual update',
    },
  ],
}

test('automatic live updates include visible news and announcements in order', () => {
  const updates = getLiveUpdateItems('auto', records)

  assert.deepEqual(
    updates.map((item) => [item.id, item.sourceType]),
    [
      ['announcement', 'Announcement'],
      ['news-news-later', 'News'],
    ],
  )
  assert.equal(updates[1].link, '#news')
})

test('manual and combined live update sources are respected', () => {
  assert.deepEqual(
    getLiveUpdateItems('manual', records).map((item) => item.sourceType),
    ['Manual update'],
  )
  assert.deepEqual(
    getLiveUpdateItems('both', records).map((item) => item.id),
    ['announcement', 'manual', 'news-news-later'],
  )
  assert.deepEqual(getLiveUpdateItems(null, records), [])
})
