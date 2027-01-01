import assert from 'node:assert/strict'
import test, { mock } from 'node:test'
import { createApp } from '../src/app.js'
import {
  AlbumModel,
  AnnouncementModel,
  EventModel,
  ManualUpdateModel,
  NewsModel,
  PhotographModel,
  SettingsModel,
  SubAlbumModel,
} from '../src/models/contentModels.js'
import { withServer } from './helpers/http.js'

function mockQuery(items) {
  return {
    sort() {
      return this
    },
    lean: async () => items,
  }
}

test('public content endpoints include record ids and visible live updates', async (t) => {
  t.after(() => mock.restoreAll())
  mock.method(EventModel, 'find', () =>
    mockQuery([
      {
        _id: 'evt-99',
        title: 'Winter Camp',
        startDate: '2026-12-28',
        visible: true,
        displayOrder: 1,
      },
    ]),
  )
  mock.method(SettingsModel, 'findOne', () => ({
    lean: async () => ({ liveUpdatesSource: 'both', liveUpdatesVisible: true }),
  }))
  mock.method(NewsModel, 'find', () =>
    mockQuery([
      {
        _id: 'n1',
        headline: 'District News',
        shortDescription: 'Summary',
        displayOrder: 1,
      },
    ]),
  )
  mock.method(AnnouncementModel, 'find', () => mockQuery([]))
  mock.method(ManualUpdateModel, 'find', () =>
    mockQuery([
      {
        _id: 'u1',
        heading: 'Manual Notice',
        shortDescription: 'Note',
        displayOrder: 2,
      },
    ]),
  )
  mock.method(AlbumModel, 'find', () =>
    mockQuery([{ _id: 'alb-1', title: 'Album', displayOrder: 1 }]),
  )
  mock.method(SubAlbumModel, 'find', () =>
    mockQuery([
      {
        _id: 'sub-1',
        parentAlbumId: 'alb-1',
        title: 'Sub',
        displayOrder: 1,
      },
    ]),
  )
  mock.method(PhotographModel, 'find', () =>
    mockQuery([
      {
        _id: 'ph-1',
        subAlbumId: 'sub-1',
        caption: 'Photo',
        image: 'https://res.cloudinary.com/demo/image/upload/p.webp',
        displayOrder: 1,
      },
    ]),
  )

  await withServer(createApp({}), async (base) => {
    const eventsBody = await (await fetch(`${base}/api/content/events`)).json()
    assert.equal(eventsBody.items[0].id, 'evt-99')

    const updates = await (
      await fetch(`${base}/api/content/live-updates`)
    ).json()
    assert.equal(updates.length, 2)
    assert.equal(updates[0].visible, true)
    assert.equal(updates[1].visible, true)

    const gallery = await (await fetch(`${base}/api/content/gallery`)).json()
    assert.equal(gallery[0].id, 'alb-1')
    assert.equal(gallery[0].subAlbums[0].id, 'sub-1')
    assert.equal(gallery[0].subAlbums[0].photos[0].id, 'ph-1')
  })
})
