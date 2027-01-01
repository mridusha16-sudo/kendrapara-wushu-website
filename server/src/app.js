import cors from 'cors'
import express from 'express'
import { responseCompression } from './middleware/compression.js'
import { createConfiguredEmailAdapter } from './services/emailAdapter.js'
import { parseOrigin } from './config/env.js'
import healthRouter from './routes/health.js'
import { createAuthRouter } from './routes/auth.js'
import { createAdminMfaRouter } from './routes/adminMfa.js'
import { createContentRouter } from './routes/content.js'
import { createContentAdminRouter } from './routes/contentAdmin.js'
import { createMediaRouter } from './routes/media.js'
import {
  securityHeaders,
  notFoundHandler,
  errorHandler,
} from './middleware/security.js'

function safeDecode(value) {
  try {
    return decodeURIComponent(value)
  } catch {
    return ''
  }
}

export function createApp(environment = process.env, adapters = {}) {
  const app = express()
  const emailAdapter =
    adapters.emailAdapter ?? createConfiguredEmailAdapter(environment)
  if (emailAdapter) {
    app.locals.sendPasswordResetEmail = emailAdapter.sendPasswordResetEmail
    app.locals.sendAccountSetupEmail = emailAdapter.sendAccountSetupEmail
  }
  app.disable('x-powered-by')
  // Behind a hosting proxy, rate limits need the visitor's address.
  app.set('trust proxy', Number(environment.TRUST_PROXY) || 0)
  app.use(securityHeaders)
  app.use(responseCompression)
  app.use(
    cors({
      // No cross-origin access unless the website origin is configured.
      origin: parseOrigin(environment.CLIENT_URL) || false,
      credentials: false,
    }),
  )
  app.use(express.json({ limit: '100kb' }))
  app.use((req, res, next) => {
    const cookieHeader = req.headers.cookie || ''
    req.cookies = {}
    for (const part of cookieHeader.split(';')) {
      const [name, ...rest] = part.trim().split('=')
      if (name) req.cookies[name] = safeDecode(rest.join('='))
    }
    next()
  })
  app.use('/api/auth', createAuthRouter())
  app.use('/api/content', createContentRouter())
  app.use('/api/admin', createAdminMfaRouter())
  app.use('/api/admin/content', createContentAdminRouter())
  app.use('/api/admin/media', createMediaRouter())
  app.use('/api/health', healthRouter)
  app.use(notFoundHandler)
  app.use(errorHandler)
  return app
}
