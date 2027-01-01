import assert from 'node:assert/strict'
import test from 'node:test'
import {
  AboutModel,
  DisciplinesModel,
  EventModel,
  FooterModel,
  HeroModel,
  NewsModel,
  PrivacyModel,
  SettingsModel,
  SponsorModel,
  SubAlbumModel,
  TermsModel,
  TrainingModel,
} from '../src/models/contentModels.js'
import { validateSingletonContent } from '../src/models/contentRules.js'
import { contentSort } from '../src/routes/contentAdminHelpers.js'

test('events require valid ISO dates and a non-reversed date range', async () => {
  const valid = new EventModel({
    title: 'Event title',
    shortDescription: 'Event summary',
    eventType: 'District event',
    startDate: '2026-12-15',
    endDate: '2026-12-16',
    venue: 'Venue pending confirmation',
  })
  await assert.doesNotReject(valid.validate())

  const invalid = new EventModel({
    title: 'Event title',
    shortDescription: 'Event summary',
    eventType: 'District event',
    startDate: '2026-02-30',
    endDate: '2026-01-01',
    venue: 'Venue pending confirmation',
  })
  await assert.rejects(invalid.validate())
})

test('news publication dates are stored as YYYY-MM-DD values', async () => {
  const article = new NewsModel({
    headline: 'Headline',
    publicationDate: '15/12/2026',
  })
  await assert.rejects(article.validate())
})

test('Sponsors & Partnerships uses one model without a type field', async () => {
  const record = new SponsorModel({ name: 'Organisation' })
  await assert.doesNotReject(record.validate())
  assert.equal(SponsorModel.schema.path('category'), undefined)
})

test('gallery sub-albums require their parent album relationship', async () => {
  const album = new SubAlbumModel({
    title: 'Album',
    description: 'Description',
  })
  await assert.rejects(album.validate())
})

test('site page models include the visitor and admin content fields', () => {
  const expected = {
    hero: ['description', 'eyebrow', 'buttons', 'slides', 'imageAlt'],
    about: [
      'eyebrow',
      'storyImage',
      'storyCaption',
      'learnMoreLabel',
      'missionTitle',
      'visionTitle',
    ],
    disciplines: ['items'],
    training: ['image', 'overlayText', 'pillars'],
    footer: ['groups', 'socialLinks'],
    privacy: ['eyebrow', 'body'],
    terms: ['eyebrow', 'body'],
    settings: ['logo', 'theme', 'fonts', 'layout'],
  }
  const modelsByName = {
    hero: HeroModel,
    about: AboutModel,
    disciplines: DisciplinesModel,
    training: TrainingModel,
    footer: FooterModel,
    privacy: PrivacyModel,
    terms: TermsModel,
    settings: SettingsModel,
  }
  for (const [name, fields] of Object.entries(expected)) {
    for (const field of fields) {
      assert.ok(modelsByName[name].schema.path(field), `${name}.${field}`)
    }
  }
})

test('singleton validation requires image descriptions and complete fixed cards', () => {
  assert.match(
    validateSingletonContent(
      'hero',
      { imageUrl: 'https://res.cloudinary.com/demo/image/upload/a.webp' },
      { imageUrl: 'https://res.cloudinary.com/demo/image/upload/a.webp' },
    )[0],
    /image alt is required/i,
  )
  assert.match(
    validateSingletonContent(
      'training',
      { pillars: ['One', 'Two', 'Three'] },
      { pillars: ['One', 'Two', 'Three'] },
    )[0],
    /four non-empty pillars/i,
  )
  assert.deepEqual(
    validateSingletonContent(
      'disciplines',
      { items: [{ title: 'Taolu', description: 'Forms' }] },
      { items: [{ title: 'Taolu', description: 'Forms' }] },
    ).length,
    1,
  )
  assert.deepEqual(
    validateSingletonContent(
      'disciplines',
      {
        items: [
          {
            label: '01 / Forms',
            title: 'Taolu',
            description: 'Forms',
            image: '/taolu.webp',
            imageAlt: 'Taolu discipline',
            linkLabel: 'Explore Taolu',
            link: 'training',
          },
        ],
      },
      {
        items: [
          {
            label: '01 / Forms',
            title: 'Taolu',
            description: 'Forms',
            image: '/taolu.webp',
            imageAlt: 'Taolu discipline',
            linkLabel: 'Explore Taolu',
            link: 'training',
          },
        ],
      },
    ),
    [],
  )
  assert.deepEqual(
    validateSingletonContent(
      'disciplines',
      { items: ['Taolu', 'Sanda'] },
      { items: ['Taolu', 'Sanda'] },
    ),
    [],
  )
})

test('admin content sorting accepts model fields and rejects unknown keys', () => {
  assert.deepEqual(contentSort(NewsModel, 'publicationDate', 'desc'), {
    publicationDate: -1,
    _id: 1,
  })
  assert.deepEqual(contentSort(NewsModel, 'missingField', 'desc'), {
    displayOrder: 1,
    _id: 1,
  })
})
