import mongoose from 'mongoose'
import { AuditLogModel } from '../models/auditLogModel.js'

const SENSITIVE_KEYS = new Set([
  'password',
  'token',
  'secret',
  'apikey',
  'authorization',
])

function stripSecrets(value) {
  if (value === null || value === undefined) return value
  if (Array.isArray(value)) return value.map(stripSecrets)
  if (value instanceof Date || value instanceof mongoose.Types.ObjectId)
    return value
  if (typeof value !== 'object') return value
  const result = {}
  for (const [key, val] of Object.entries(value)) {
    if (
      SENSITIVE_KEYS.has(key.toLowerCase()) ||
      /password|token|secret|apikey|authorization/i.test(key)
    ) {
      result[key] = '[redacted]'
    } else {
      result[key] = stripSecrets(val)
    }
  }
  return result
}

export async function writeAuditEvent(event) {
  const entry = {
    actor: event.actor || 'system',
    actorRole: event.actorRole || event.request?.auth?.roles?.join(', ') || '',
    ip: event.ip || event.request?.ip || '',
    device: String(
      event.device || event.request?.get?.('user-agent') || '',
    ).slice(0, 500),
    action: event.action,
    targetType: event.targetType || '',
    targetId: event.targetId || '',
    outcome: event.outcome || 'success',
    before: stripSecrets(event.before ?? null),
    after: stripSecrets(event.after ?? null),
    metadata: stripSecrets(event.metadata ?? null),
    createdAt: event.createdAt ? new Date(event.createdAt) : new Date(),
  }

  await AuditLogModel.create(entry)
  return entry
}

export { stripSecrets }
