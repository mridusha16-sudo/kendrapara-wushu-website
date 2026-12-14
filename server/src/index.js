import 'dotenv/config'
import { connectDB } from './config/db.js'
import { createApp } from './app.js'

const port = Number(process.env.PORT || 5000)
const app = createApp(process.env)

connectDB(process.env.MONGODB_URI)
  .catch((err) => {
    console.error('Database connection failed:', err.message)
  })
  .finally(() => {
    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`)
    })
  })
