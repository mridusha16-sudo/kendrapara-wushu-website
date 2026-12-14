import cors from 'cors'
import express from 'express'
import healthRouter from './routes/health.js'
import authRouter from './routes/auth.js'
import { createContentRouter } from './routes/content.js'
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
  app.use((req, res, next) => {
    const cookieHeader = req.headers.cookie || ''
    req.cookies = {}
    for (const part of cookieHeader.split(';')) {
      const [name, ...rest] = part.trim().split('=')
      if (name) req.cookies[name] = decodeURIComponent(rest.join('='))
    }
    next()
  })
  app.use('/api/auth', authRouter)
  app.use('/api/content', createContentRouter())
  app.use('/api/health', healthRouter)
  app.use(notFoundHandler)
  app.use(errorHandler)
  return app
}
