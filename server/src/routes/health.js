import express from 'express'
import { isDbConnected } from '../config/db.js'

export function createHealthRouter(isConnected = isDbConnected) {
  const router = express.Router()

  // Without the database the API cannot serve content or sign anyone in, so
  // hosting health checks must see a failure.
  router.get('/', (req, res) => {
    const connected = isConnected()
    res.status(connected ? 200 : 503).json({
      status: connected ? 'ok' : 'unavailable',
      db: connected ? 'connected' : 'disconnected',
    })
  })

  return router
}

export default createHealthRouter()
