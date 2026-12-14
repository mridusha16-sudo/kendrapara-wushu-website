import mongoose from 'mongoose'

export async function connectDB(uri) {
  if (!uri) {
    console.log('Database connection skipped: MONGODB_URI is not configured.')
    return false
  }
  try {
    await mongoose.connect(uri)
    console.log(`Database connected: ${mongoose.connection.name}`)
    return true
  } catch (error) {
    console.error('Database connection failed:', error.message)
    return false
  }
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1
}
