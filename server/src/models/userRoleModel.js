import mongoose from 'mongoose'

const roleSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, maxlength: 50 },
  description: { type: String, default: '', maxlength: 250 },
  permissions: { type: [String], default: [] },
  createdAt: { type: Date, default: Date.now },
})

export const RoleModel =
  mongoose.models.Role || mongoose.model('Role', roleSchema)

const userSchema = new mongoose.Schema({
  fullName: { type: String, default: '' },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  role: { type: String, required: true },
  roles: { type: [String], default: [] },
  isPlatformAdmin: { type: Boolean, default: false, index: true },
  enabled: { type: Boolean, default: true },
  failedLoginAttempts: { type: Number, default: 0 },
  lockedUntil: { type: Date, default: null },
  loginAttemptReservations: {
    type: [{ _id: false, id: String, at: Date }],
    default: undefined,
  },
  mfaEnabled: { type: Boolean, default: false },
  totpSecret: { type: String, default: null },
  pendingTotpSecret: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
})

export const UserModel =
  mongoose.models.User || mongoose.model('User', userSchema)

const sessionSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true, unique: true },
  userId: { type: String, required: true, index: true },
  permissions: { type: [String], default: [] },
  createdAt: { type: Date, required: true },
  lastActive: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
  purpose: { type: String, enum: ['session', 'mfa-setup'], default: 'session' },
})
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export const SessionModel =
  mongoose.models.Session || mongoose.model('Session', sessionSchema)

const passwordResetSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true, unique: true },
  userId: { type: String, required: true, index: true },
  expiresAt: { type: Date, required: true },
  purpose: {
    type: String,
    enum: ['password-reset', 'account-setup'],
    default: 'password-reset',
  },
})
passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export const PasswordResetTokenModel =
  mongoose.models.PasswordResetToken ||
  mongoose.model('PasswordResetToken', passwordResetSchema)

const mfaRecoverySchema = new mongoose.Schema({
  tokenHash: { type: String, required: true, unique: true, index: true },
  userId: { type: String, required: true, index: true },
  expiresAt: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now },
})
mfaRecoverySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export const MfaRecoveryTokenModel =
  mongoose.models.MfaRecoveryToken ||
  mongoose.model('MfaRecoveryToken', mfaRecoverySchema)
