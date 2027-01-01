import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
dotenv.config({
  path: join(dirname(fileURLToPath(import.meta.url)), '..', '.env'),
})
import mongoose from 'mongoose'
import { connectDB } from './config/db.js'
import { createShutdown } from './config/shutdown.js'
import { createApp } from './app.js'
import { validateEnv } from './config/env.js'

import { seedPlatformAdmin } from './routes/authAdmin.js'

const environment = process.env
const { valid, errors } = validateEnv(environment)
if (!valid) {
  console.error('Environment validation failed:', errors.join(' '))
  process.exit(1)
}

const port = Number(environment.PORT || 5000)
const app = createApp(environment)

connectDB(environment.MONGODB_URI)
  .then(async (connected) => {
    if (
      connected &&
      environment.PLATFORM_ADMIN_EMAIL &&
      environment.PLATFORM_ADMIN_PASSWORD
    ) {
      await seedPlatformAdmin(
        environment.PLATFORM_ADMIN_EMAIL,
        environment.PLATFORM_ADMIN_PASSWORD,
      )
    }
    const server = app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`)
    })
    const shutdown = createShutdown({
      server,
      disconnect: () => mongoose.disconnect(),
    })
    process.once('SIGTERM', () => shutdown('SIGTERM'))
    process.once('SIGINT', () => shutdown('SIGINT'))
  })
  .catch((error) => {
    console.error('Server startup failed:', error?.name || 'Error')
    process.exitCode = 1
  })
