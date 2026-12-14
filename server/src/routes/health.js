import express from 'express'
import { isDbConnected } from '../config/db.js'

const router = express.Router()

router.get('/', (req, res) => {
  res.json({
    status: 'ok',
    db: isDbConnected() ? 'connected' : 'disconnected',
  })
})

export default router
