import assert from 'node:assert/strict'
import test from 'node:test'
import { createApp } from '../src/app.js'

test('health endpoint reports service status', async () => {
  const app = createApp({ CLIENT_URL: 'http://localhost:5173' })
  const server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  const address = server.address()

  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/api/health`)
    assert.equal(response.status, 200)
    assert.equal(
      response.headers.get('access-control-allow-origin'),
      'http://localhost:5173',
    )
    assert.deepEqual(await response.json(), {
      status: 'ok',
      db: 'disconnected',
    })
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    )
  }
})

test('JSON request body limit rejects payloads over 100 KB', async () => {
  const app = createApp({ CLIENT_URL: 'http://localhost:5173' })
  app.post('/test-json-limit', (req, res) => res.json({ received: true }))
  const server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  const address = server.address()

  try {
    const response = await fetch(
      `http://127.0.0.1:${address.port}/test-json-limit`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: 'x'.repeat(102401) }),
      },
    )
    assert.equal(response.status, 413)
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    )
  }
})
