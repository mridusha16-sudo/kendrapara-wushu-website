import mongoose from 'mongoose'

export async function connectDB(uri) {
  if (!uri) {
    console.log('Database connection skipped: MONGODB_URI is not configured.')
    return false
  }
  await mongoose.connect(uri)
  console.log(`Database connected: ${mongoose.connection.name}`)
}
