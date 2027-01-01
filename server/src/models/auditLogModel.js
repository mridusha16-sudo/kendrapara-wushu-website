import mongoose from 'mongoose'

const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: String, default: 'system' },
    actorRole: { type: String, default: '' },
    ip: { type: String, default: '' },
    device: { type: String, default: '' },
    action: { type: String, required: true },
    targetType: { type: String, default: '' },
    targetId: { type: String, default: '' },
    outcome: { type: String, enum: ['success', 'failure'], default: 'success' },
    before: { type: mongoose.Schema.Types.Mixed, default: null },
    after: { type: mongoose.Schema.Types.Mixed, default: null },
    metadata: { type: mongoose.Schema.Types.Mixed, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false, bufferCommands: false },
)

auditLogSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 60 * 60 * 24 * 365 },
)

function rejectAuditMutation() {
  throw new Error('Audit records are append-only.')
}

for (const operation of [
  'updateOne',
  'updateMany',
  'replaceOne',
  'findOneAndUpdate',
  'findOneAndReplace',
  'deleteOne',
  'deleteMany',
  'findOneAndDelete',
]) {
  auditLogSchema.pre(operation, rejectAuditMutation)
}
auditLogSchema.pre(
  'deleteOne',
  { document: true, query: false },
  rejectAuditMutation,
)
auditLogSchema.pre('bulkWrite', rejectAuditMutation)
auditLogSchema.pre('save', function () {
  if (!this.isNew) rejectAuditMutation()
})

export const AuditLogModel =
  mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema)

export default AuditLogModel
