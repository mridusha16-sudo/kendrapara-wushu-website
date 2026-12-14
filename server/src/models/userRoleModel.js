import mongoose from 'mongoose'

const roleSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  permissions: { type: [String], default: [] },
  createdAt: { type: Date, default: Date.now },
})

export const RoleModel =
  mongoose.models.Role || mongoose.model('Role', roleSchema)

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  role: { type: String, required: true },
  mfaEnabled: { type: Boolean, default: false },
  totpSecret: { type: String, default: null },
  pendingTotpSecret: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
})

export const UserModel =
  mongoose.models.User || mongoose.model('User', userSchema)
