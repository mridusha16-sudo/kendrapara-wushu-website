import express from 'express'
import { RoleModel, UserModel } from '../models/userRoleModel.js'
import { createAuthRolesRouter } from './authRoles.js'
import { createAuthReadRouter } from './authRead.js'
import { createUserAdminRouter } from './userAdmin.js'
import { hashPassword, isCommonPassword } from '../utils/crypto.js'
import {
  associationAdminPermissions,
  delegatedRolePermissions,
  platformAdminPermissions,
} from '../utils/rolePermissions.js'

export function createAuthAdminRouter() {
  const router = express.Router()

  router.use(createUserAdminRouter())
  router.use('/roles', createAuthRolesRouter())
  router.use(createAuthReadRouter())

  return router
}

export async function seedPlatformAdmin(email, password) {
  if (!email || !password) return
  const normalizedEmail = email.trim().toLowerCase()
  if (password.length < 12 || isCommonPassword(password)) {
    throw new Error(
      'Configured Platform Admin password does not meet the password policy.',
    )
  }
  await RoleModel.updateOne(
    { name: 'platform-admin' },
    {
      $set: { permissions: platformAdminPermissions },
      $setOnInsert: { name: 'platform-admin' },
    },
    { upsert: true },
  )
  for (const [name, permissions] of Object.entries(delegatedRolePermissions)) {
    await RoleModel.updateOne(
      { name },
      { $setOnInsert: { name, permissions } },
      { upsert: true },
    )
  }
  await RoleModel.updateOne(
    { name: 'association-admin' },
    {
      $setOnInsert: {
        name: 'association-admin',
        permissions: associationAdminPermissions,
      },
    },
    { upsert: true },
  )
  await UserModel.updateOne(
    { email: normalizedEmail },
    {
      $setOnInsert: {
        email: normalizedEmail,
        passwordHash: hashPassword(password),
        role: 'platform-admin',
      },
      $set: { isPlatformAdmin: true },
    },
    { upsert: true },
  )
}
