import mongoose from 'mongoose'
import { setServers } from 'node:dns'

export function configureMongoDBDNS() {
  const raw = process.env.MONGODB_DNS_SERVERS
  if (!raw) return
  const servers = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (!servers.length) throw new Error('MONGODB_DNS_SERVERS must not be empty.')
  setServers(servers)
  console.log('Configured MongoDB DNS servers.')
}

export async function connectDB(uri) {
  if (!uri) {
    console.log('Database connection skipped: MONGODB_URI is not configured.')
    return false
  }
  try {
    configureMongoDBDNS()
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    })
    console.log(`Database connected: ${mongoose.connection.name}`)
    return true
  } catch (error) {
    console.error('Database connection failed:', error.code || error.name)
    return false
  }
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1
}
