import cors from 'cors'
import express from 'express'
import healthRouter from './routes/health.js'
import {
  securityHeaders,
  notFoundHandler,
  errorHandler,
} from './middleware/security.js'

export function createApp(environment = process.env) {
  const app = express()
  app.disable('x-powered-by')
  app.use(securityHeaders)
  app.use(
    cors({
      origin: environment.CLIENT_URL || true,
      credentials: false,
    }),
  )
  app.use(express.json({ limit: '100kb' }))
  app.use('/api/health', healthRouter)
  app.use(notFoundHandler)
  app.use(errorHandler)
  return app
}
