import 'dotenv/config'
import { connectDB } from './config/db.js'
import { createApp } from './app.js'
import { validateEnv } from './config/env.js'

const environment = process.env
const { valid, errors } = validateEnv(environment)
if (!valid) {
  console.error('Environment validation failed:', errors.join(' '))
  process.exit(1)
}

const port = Number(environment.PORT || 5000)
const app = createApp(environment)

connectDB(environment.MONGODB_URI).finally(() => {
  app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`)
  })
})
