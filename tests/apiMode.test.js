import assert from 'node:assert/strict'
import test from 'node:test'

test('visitor content loads locally by default in a browser environment', async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {},
  })

  try {
    const { useRemoteApi } = await import('../client/src/services/apiClient.js')
    const { getSiteContent } =
      await import('../client/src/services/siteContentService.js')
    assert.equal(useRemoteApi, false)
    assert.equal(
      (await getSiteContent()).content.hero.title,
      'STRENGTH IN MOTION.',
    )
  } finally {
    if (original) Object.defineProperty(globalThis, 'window', original)
    else delete globalThis.window
  }
})
