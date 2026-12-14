import assert from 'node:assert/strict'
import test from 'node:test'
import { getImageUrl } from '../client/src/services/mediaService.js'

test('getImageUrl maps legacy JPEG references to optimised WebP paths', () => {
  assert.equal(
    getImageUrl('/Hero_banner_page.jpg?v=old'),
    '/hero-banner-page.webp',
  )
  assert.equal(getImageUrl('/Dojo_training.jpg'), '/dojo-training.webp')
  assert.equal(getImageUrl('/wushu_competition.jpg'), '/wushu-competition.webp')
  assert.equal(getImageUrl('/Sanda.jpg'), '/sanda.webp')
  assert.equal(getImageUrl('/taolu.jpg'), '/taolu.webp')
  assert.equal(getImageUrl('/medal_ceremony.jpg?v=old'), '/medal-ceremony.webp')
})

test('getImageUrl removes cache parameters and rejects empty values', () => {
  assert.equal(getImageUrl('/custom-image.webp?v=123'), '/custom-image.webp')
  assert.equal(getImageUrl(''), '')
  assert.equal(getImageUrl(null), '')
})
