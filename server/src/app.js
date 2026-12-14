import cors from 'cors'
import express from 'express'
import healthRouter from './routes/health.js'

export function createApp(environment = process.env) {
  const app = express()
  app.disable('x-powered-by')
  app.use(
    cors({
      origin: environment.CLIENT_URL || true,
      credentials: false,
    }),
  )
  app.use(express.json({ limit: '100kb' }))
  app.use('/api/health', healthRouter)
  app.use((error, req, res, next) => {
    if (error?.type === 'entity.too.large') {
      res.status(413).json({ error: 'Request body exceeds 100 KB.' })
      return
    }
    next(error)
  })
  return app
}
