import assert from 'node:assert/strict'
import test from 'node:test'
import express from 'express'
import { createApp } from '../src/app.js'
import { responseCompression } from '../src/middleware/compression.js'
import { withServer } from './helpers/http.js'

test('health endpoint reports service status', async () => {
  const app = createApp({ CLIENT_URL: 'http://localhost:5173' })
  const server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  const address = server.address()

  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/api/health`)
    // No database is connected in this test.
    assert.equal(response.status, 503)
    assert.equal(
      response.headers.get('access-control-allow-origin'),
      'http://localhost:5173',
    )
    assert.deepEqual(await response.json(), {
      status: 'unavailable',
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

test('protected content administration rejects direct access without a session', async () => {
  const app = createApp({ CLIENT_URL: 'http://localhost:5173' })
  const server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  const address = server.address()

  try {
    for (const path of [
      '/api/admin/content/dojos',
      '/api/auth/users',
      '/api/auth/roles',
      '/api/auth/messages',
      '/api/auth/audit',
    ]) {
      const response = await fetch(`http://127.0.0.1:${address.port}${path}`)
      assert.equal(response.status, 401, path)
      assert.deepEqual(await response.json(), {
        error: 'Authentication required.',
      })
    }
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    )
  }
})

test('large JSON responses are gzip compressed for clients that accept gzip', async () => {
  const app = express()
  app.use(responseCompression)
  app.get('/test-compression', (_req, res) =>
    res.json({ text: 'compressed response '.repeat(100) }),
  )
  await withServer(app, async (base) => {
    const response = await fetch(`${base}/test-compression`, {
      headers: { 'Accept-Encoding': 'gzip' },
    })
    assert.equal(response.headers.get('content-encoding'), 'gzip')
    assert.match(response.headers.get('vary'), /Accept-Encoding/)
    assert.match((await response.json()).text, /^compressed response/)
  })
})
