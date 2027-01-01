// Operator-run authenticator reset. Not exposed over HTTP.
import {
  MfaRecoveryTokenModel,
  SessionModel,
  UserModel,
} from '../models/userRoleModel.js'
import { requiresMfa } from '../utils/authPolicy.js'
import {
  encryptSecret,
  generateTotpSecret,
  verifyPassword,
} from '../utils/crypto.js'
import { ENROLMENT_CODE_TTL_MS, issueTicket } from '../utils/mfaTicket.js'
import { writeAuditEvent } from './auditService.js'
import { clearAttempts } from './loginAttempts.js'

export async function resetMfa({
  email,
  operator,
  operatorKey,
  operatorKeyHash,
}) {
  if (!operatorKeyHash) {
    throw new Error('MFA_OPERATOR_KEY_HASH is not configured.')
  }
  const name = String(operator || '').trim()
  if (!name) throw new Error('An operator name is required.')
  const actor = `operator:${name}`
  if (!verifyPassword(String(operatorKey || ''), operatorKeyHash)) {
    await writeAuditEvent({
      actor,
      actorRole: 'operator',
      ip: 'local',
      device: 'operator-cli',
      action: 'mfa.reset.denied',
      outcome: 'failure',
    })
    throw new Error('Operator key is incorrect.')
  }
  const user = await UserModel.findOne({
    email: String(email || '')
      .trim()
      .toLowerCase(),
  })
  if (!user?.enabled) throw new Error('No enabled account has that email.')

  const event = {
    actor,
    actorRole: 'operator',
    ip: 'local',
    device: 'operator-cli',
    targetType: 'user',
    targetId: user.id,
  }
  // Recorded first, so a partly completed reset is still traceable.
  await writeAuditEvent({ ...event, action: 'mfa.reset.started' })

  const needsEnrolment = requiresMfa(user)
  user.mfaEnabled = false
  user.totpSecret = null
  user.pendingTotpSecret = needsEnrolment
    ? encryptSecret(generateTotpSecret())
    : null
  await user.save()
  await clearAttempts(user)
  await SessionModel.deleteMany({ userId: String(user.id) })
  await MfaRecoveryTokenModel.deleteMany({ userId: String(user.id) })
  await writeAuditEvent({ ...event, action: 'mfa.reset.completed' })

  return {
    enrolmentCode: needsEnrolment
      ? issueTicket(
          'enrol',
          [user.id, user.pendingTotpSecret],
          ENROLMENT_CODE_TTL_MS,
        )
      : null,
  }
}
