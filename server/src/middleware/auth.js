import { generateToken } from '../utils/crypto.js'

const sessions = new Map()

export function createSession(userId, permissions = []) {
  const token = generateToken(32)
  const now = Date.now()
  sessions.set(token, { userId, permissions, createdAt: now, lastActive: now })
  return token
}

export async function getSession(token) {
  const s = sessions.get(token)
  if (!s) return null
  const idle = Date.now() - s.lastActive
  const absolute = Date.now() - s.createdAt
  if (idle > 10 * 60 * 1000 || absolute > 8 * 60 * 60 * 1000) {
    sessions.delete(token)
    return null
  }
  s.lastActive = Date.now()
  return { userId: s.userId, permissions: s.permissions, sessionId: token }
}

export function destroySession(token) {
  sessions.delete(token)
}

export function destroyUserSessions(userId) {
  for (const [token, s] of sessions) {
    if (s.userId === userId) sessions.delete(token)
  }
}

export function requireAuth(req, res, next) {
  const token = req.cookies?.session || req.headers['x-session-token']
  getSession(token)
    .then((s) => {
      if (!s) {
        res.status(401).json({ error: 'Authentication required.' })
        return
      }
      req.auth = {
        userId: s.userId,
        permissions: s.permissions,
        sessionId: token,
      }
      next()
    })
    .catch(() => {
      res.status(401).json({ error: 'Authentication required.' })
    })
}

export function createRateLimiter({
  windowMs,
  max,
  message = 'Too many requests.',
  keyFn,
  now = () => Date.now(),
}) {
  const hits = new Map()
  return (req, res, next) => {
    const key = keyFn
      ? keyFn(req)
      : req.ip || req.socket?.remoteAddress || 'global'
    const current = now()
    const recent = (hits.get(key) || []).filter((ts) => current - ts < windowMs)
    if (recent.length >= max) {
      res.status(429).json({ error: message })
      return
    }
    recent.push(current)
    hits.set(key, recent)
    next()
  }
}
