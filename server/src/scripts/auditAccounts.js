// Read-only account consistency report. Usage, from server/:
//   node src/scripts/auditAccounts.js
import mongoose from 'mongoose'
import { findAccountIssues } from '../services/accountAudit.js'
import { isPlatformAdmin, requiresMfa } from '../utils/authPolicy.js'
import { connectForScript } from './scriptSupport.js'

const present = (field) => ({
  $ne: [{ $ifNull: [`$${field}`, null] }, null],
})

const mask = (email) => String(email || '').replace(/^(.).*(@.*)$/, '$1***$2')

try {
  await connectForScript()
  const users = await mongoose.connection.db
    .collection('users')
    .aggregate([
      {
        $project: {
          email: 1,
          role: 1,
          roles: 1,
          isPlatformAdmin: 1,
          enabled: 1,
          mfaEnabled: 1,
          hasTotpSecret: present('totpSecret'),
          hasPendingSecret: present('pendingTotpSecret'),
          hasPermissionOverride: present('permissions'),
        },
      },
    ])
    .toArray()
  let flagged = 0
  for (const user of users) {
    const issues = findAccountIssues(user)
    if (issues.length) flagged += 1
    if (issues.length || isPlatformAdmin(user) || requiresMfa(user)) {
      console.log(
        JSON.stringify({
          account: mask(user.email),
          platformAdminFlag: user.isPlatformAdmin === true,
          role: user.role,
          roles: user.roles || [],
          enabled: user.enabled !== false,
          mfaEnabled: user.mfaEnabled === true,
          issues,
        }),
      )
    }
  }
  console.log(`Accounts checked: ${users.length}; with issues: ${flagged}`)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
