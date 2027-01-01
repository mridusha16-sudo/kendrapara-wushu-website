import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { getYouTubeEmbedUrl, isSafeUrl } from '../client/src/utils/urls.js'

test('security URL behavior accepts HTTPS and rejects unsafe external URLs', () => {
  assert.equal(isSafeUrl('https://example.org'), true)
  assert.equal(isSafeUrl('http://example.org'), false)
  assert.equal(isSafeUrl('https://user:pass@example.org'), false)
  assert.equal(isSafeUrl('javascript:alert(1)'), false)
  assert.equal(
    getYouTubeEmbedUrl('https://www.youtube.com/watch?v=abcDEF_1234'),
    'https://www.youtube-nocookie.com/embed/abcDEF_1234',
  )
  assert.equal(getYouTubeEmbedUrl('http://youtu.be/abcDEF_1234'), null)
})

test('visitor form and navigation expose required limits and controls', async () => {
  const [contact, navbar, app] = await Promise.all([
    readFile(
      new URL('../client/src/sections/ContactSection.jsx', import.meta.url),
      'utf8',
    ),
    readFile(
      new URL('../client/src/components/Navbar.jsx', import.meta.url),
      'utf8',
    ),
    readFile(new URL('../client/src/App.jsx', import.meta.url), 'utf8'),
  ])

  assert.match(contact, /maxLength=\{100\}/)
  assert.match(contact, /maxLength=\{254\}/)
  assert.match(contact, /maxLength=\{20\}/)
  assert.match(contact, /maxLength=\{2000\}/)
  assert.match(navbar, /event\.key === 'Escape'/)
  assert.match(navbar, /pointerdown/)
  assert.match(navbar, /prefers-color-scheme/)
  assert.match(app, /Skip to Content/)
  assert.match(app, /main id="main-content"/)
})
