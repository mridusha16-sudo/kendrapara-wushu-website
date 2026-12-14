import mongoose from 'mongoose'
import { AuditLogModel } from '../models/auditLogModel.js'

const SENSITIVE_KEYS = new Set([
  'password',
  'token',
  'secret',
  'apiKey',
  'authorization',
])

function stripSecrets(value) {
  if (value === null || value === undefined) return value
  if (Array.isArray(value)) return value.map(stripSecrets)
  if (typeof value !== 'object') return value
  const result = {}
  for (const [key, val] of Object.entries(value)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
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
    action: event.action,
    targetType: event.targetType || '',
    targetId: event.targetId || '',
    outcome: event.outcome || 'success',
    before: stripSecrets(event.before ?? null),
    after: stripSecrets(event.after ?? null),
    metadata: stripSecrets(event.metadata ?? null),
    createdAt: event.createdAt ? new Date(event.createdAt) : new Date(),
  }

  if (mongooseReady()) {
    await AuditLogModel.create(entry)
  }
  return entry
}

function mongooseReady() {
  try {
    return (globalThis.mongoose?.connection?.readyState ?? 0) === 1
  } catch {
    return false
  }
}

export { stripSecrets }
