import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getYouTubeEmbedUrl,
  isSafeUrl,
  isYouTubeUrl,
} from '../client/src/utils/urls.js'

test('isSafeUrl accepts absolute HTTP(S) URLs without credentials', () => {
  assert.equal(isSafeUrl('https://example.org/article'), true)
  assert.equal(isSafeUrl('http://example.org/article'), true)
  assert.equal(isSafeUrl('https://user:pass@example.org/article'), false)
})

test('isSafeUrl rejects executable, relative, and malformed URLs', () => {
  assert.equal(isSafeUrl('javascript:alert(1)'), false)
  assert.equal(isSafeUrl('data:text/html,unsafe'), false)
  assert.equal(isSafeUrl('/relative/path'), false)
  assert.equal(isSafeUrl('not a URL'), false)
  assert.equal(isSafeUrl(''), false)
})

test('isYouTubeUrl recognises supported YouTube URL forms only', () => {
  assert.equal(
    isYouTubeUrl('https://www.youtube.com/watch?v=abcDEF_1234'),
    true,
  )
  assert.equal(isYouTubeUrl('https://youtu.be/abcDEF_1234'), true)
  assert.equal(isYouTubeUrl('https://youtube.com/shorts/abcDEF_1234'), true)
  assert.equal(
    isYouTubeUrl('https://youtube.com.evil.example/watch?v=abcDEF_1234'),
    false,
  )
  assert.equal(isYouTubeUrl('javascript:alert(1)'), false)
  assert.equal(isYouTubeUrl('https://youtube.com/watch?v=short'), false)
})

test('YouTube embed URL uses the privacy-enhanced host', () => {
  assert.equal(
    getYouTubeEmbedUrl('https://youtu.be/abcDEF_1234'),
    'https://www.youtube-nocookie.com/embed/abcDEF_1234',
  )
  assert.equal(getYouTubeEmbedUrl('https://example.org/video'), null)
})
