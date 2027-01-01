import { generateToken, hashToken } from '../utils/crypto.js'
import { SessionModel, UserModel } from '../models/userRoleModel.js'
import { getEffectivePermissions } from '../services/rolePermissionService.js'
import {
  requiresMfa,
  SESSION_ABSOLUTE_MS,
  SESSION_IDLE_MS,
} from '../utils/authPolicy.js'

export async function createSession(userId, permissions = []) {
  const token = generateToken(32)
  const now = Date.now()
  await SessionModel.create({
    tokenHash: hashToken(token),
    userId: String(userId),
    permissions,
    createdAt: new Date(now),
    lastActive: new Date(now),
    expiresAt: new Date(now + SESSION_ABSOLUTE_MS),
  })
  return token
}

export async function getSession(token) {
  if (!token) return null
  const now = Date.now()
  const s = await SessionModel.findOne({
    tokenHash: hashToken(token),
    purpose: 'session',
    expiresAt: { $gt: new Date(now) },
  })
  if (!s) return null
  const user = await UserModel.findById(s.userId)
  if (!user?.enabled || (requiresMfa(user) && !user.mfaEnabled)) {
    await SessionModel.deleteOne({ _id: s._id })
    return null
  }
  if (now - s.lastActive.getTime() >= SESSION_IDLE_MS) {
    await SessionModel.deleteOne({ _id: s._id })
    return null
  }
  s.permissions = await getEffectivePermissions(user)
  s.lastActive = new Date(now)
  await s.save()
  return {
    userId: s.userId,
    permissions: s.permissions,
    sessionId: token,
    role: user.role,
    roles: user.roles?.length ? user.roles : [user.role],
  }
}

export async function destroySession(token) {
  if (!token) return
  await SessionModel.deleteOne({ tokenHash: hashToken(token) })
}

export async function destroyUserSessions(userId) {
  await SessionModel.deleteMany({ userId: String(userId) })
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
        role: s.role,
        roles: s.roles,
      }
      next()
    })
    .catch((error) => {
      console.error('Session validation failed:', error?.name || 'Error')
      res.status(503).json({
        error: 'Unable to verify your session. Please try again later.',
      })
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
