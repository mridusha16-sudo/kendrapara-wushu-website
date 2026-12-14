import assert from 'node:assert/strict'
import test from 'node:test'
import { getImageUrl } from '../client/src/services/mediaService.js'

test('getImageUrl returns the supplied media path without legacy rewriting', () => {
  assert.equal(getImageUrl('/hero-banner-page.webp'), '/hero-banner-page.webp')
  assert.equal(getImageUrl('/legacy-image.jpg'), '/legacy-image.jpg')
  assert.equal(
    getImageUrl('/custom-image.webp?v=123'),
    '/custom-image.webp?v=123',
  )
})

test('getImageUrl trims valid paths and rejects empty values', () => {
  assert.equal(getImageUrl(' /custom-image.webp '), '/custom-image.webp')
  assert.equal(getImageUrl(''), '')
  assert.equal(getImageUrl(null), '')
})
