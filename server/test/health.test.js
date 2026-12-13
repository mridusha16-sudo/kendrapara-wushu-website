import assert from 'node:assert/strict'
import { once } from 'node:events'
import express from 'express'
import test from 'node:test'
import healthRouter from '../src/routes/health.js'

test('GET /api/health reports service health without a database connection', async (t) => {
  const app = express()
  app.use('/api/health', healthRouter)
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()))
  }))

  const address = server.address()
  const response = await fetch(`http://127.0.0.1:${address.port}/api/health`)

  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), {
    status: 'ok',
    db: 'disconnected',
  })
})
