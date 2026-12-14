import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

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
