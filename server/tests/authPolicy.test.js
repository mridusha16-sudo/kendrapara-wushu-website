import assert from 'node:assert/strict'
import test from 'node:test'
import {
  canDisablePlatformAdmin,
  canAssignRolePermissions,
  isPlatformAdmin,
  getLoginDecision,
  isResetTokenValid,
  canDelegatePermissions,
} from '../src/utils/authPolicy.js'

test('last active Platform Admin cannot be disabled', () => {
  assert.equal(canDisablePlatformAdmin(1), false)
  assert.equal(canDisablePlatformAdmin(2), true)
  assert.equal(isPlatformAdmin({ isPlatformAdmin: true }), true)
  assert.equal(isPlatformAdmin({ role: 'platform-admin' }), false)
})

test('login permits valid credentials only after required MFA', () => {
  const associationAdmin = { enabled: true, mfaEnabled: false }
  const platformAdmin = {
    enabled: true,
    isPlatformAdmin: true,
    mfaEnabled: false,
  }
  assert.equal(
    getLoginDecision({ user: associationAdmin, passwordValid: true }),
    'allowed',
  )
  assert.equal(
    getLoginDecision({ user: platformAdmin, passwordValid: true }),
    'mfa-setup-required',
  )
  assert.equal(
    getLoginDecision({
      user: { ...platformAdmin, mfaEnabled: true },
      passwordValid: true,
      totpValid: false,
    }),
    'mfa-required',
  )
  assert.equal(
    getLoginDecision({ user: associationAdmin, passwordValid: false }),
    'invalid-credentials',
  )
})

test('reset tokens expire and permission delegation cannot exceed the actor', () => {
  assert.equal(isResetTokenValid({ expiresAt: new Date(200) }, 199), true)
  assert.equal(isResetTokenValid({ expiresAt: new Date(200) }, 200), false)
  assert.equal(canDelegatePermissions(['news.view'], ['news.view']), true)
  assert.equal(
    canDelegatePermissions(['news.view'], ['news.view', 'news.delete']),
    false,
  )
})

test('platform permissions stay on the reserved admin role', () => {
  for (const permission of [
    'platform.settings',
    'users.manage',
    'roles.manage',
    'audit.view',
    'platform.admin.mfa',
  ]) {
    assert.equal(canAssignRolePermissions('custom role', [permission]), false)
    assert.equal(canAssignRolePermissions('platform-admin', [permission]), true)
  }
  assert.equal(
    canAssignRolePermissions('Office Helper', ['news.view', 'faqs.edit']),
    true,
  )
})
