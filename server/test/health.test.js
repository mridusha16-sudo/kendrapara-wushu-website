import assert from 'node:assert/strict'
import express from 'express'
import test from 'node:test'
import { createHealthRouter } from '../src/routes/health.js'
import { withServer } from '../tests/helpers/http.js'

async function health(connected) {
  const app = express()
  app.use(
    '/api/health',
    createHealthRouter(() => connected),
  )
  return withServer(app, async (base) => {
    const response = await fetch(`${base}/api/health`)
    return { status: response.status, body: await response.json() }
  })
}

test('health is unavailable without a database connection', async () => {
  assert.deepEqual(await health(false), {
    status: 503,
    body: { status: 'unavailable', db: 'disconnected' },
  })
})

test('health is ok with a database connection', async () => {
  assert.deepEqual(await health(true), {
    status: 200,
    body: { status: 'ok', db: 'connected' },
  })
})
