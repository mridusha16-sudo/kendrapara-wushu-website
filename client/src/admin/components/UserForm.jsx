import { useState } from 'react'
import { sendJson } from '../adminApi.js'
import AdminConfirmDialog from './AdminConfirmDialog.jsx'
import RolePermissionSummary from './RolePermissionSummary.jsx'

function initialRoles(user) {
  if (!user) return []
  return user.roles?.length ? user.roles : [user.role]
}

export default function UserForm({ mode, user, roles, onSave, onClose }) {
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    password: '',
    sendSetupEmail: false,
    roles: initialRoles(user),
    enabled: user?.enabled !== false,
  })
  const [saving, setSaving] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  const assignable = roles.filter((role) => role.name !== 'platform-admin')
  const effective = [
    ...new Set(
      assignable
        .filter((role) => form.roles.includes(role.name))
        .flatMap((role) => role.permissions || []),
    ),
  ]

  const setField = (field, value) =>
    setForm((current) => ({ ...current, [field]: value }))

  const toggleRole = (name) =>
    setField(
      'roles',
      form.roles.includes(name)
        ? form.roles.filter((item) => item !== name)
        : [...form.roles, name],
    )

  function review(event) {
    event.preventDefault()
    setError('')
    if (!form.fullName.trim() || !form.email.trim()) {
      return setError('Full name and email are required.')
    }
    if (!form.roles.length) return setError('Select at least one role.')
    if (
      mode === 'create' &&
      !form.sendSetupEmail &&
      form.password.length < 12
    ) {
      return setError('Password must be at least 12 characters.')
    }
    setConfirmOpen(true)
  }

  async function save() {
    setConfirmOpen(false)
    setSaving(true)
    const { password, ...details } = form
    try {
      if (mode === 'create') {
        await sendJson(
          '/api/auth/users',
          'POST',
          form.sendSetupEmail ? details : { ...details, password },
        )
      } else {
        await sendJson(`/api/auth/users/${user.id}`, 'PATCH', details)
      }
      onSave()
    } catch (failure) {
      setError(failure.message || 'Unable to save user.')
    } finally {
      setSaving(false)
    }
  }

  const textField = (field, label, type = 'text') => (
    <label className="admin-field-row">
      <span className="admin-field-label">{label}</span>
      <input
        className="admin-field-input"
        type={type}
        value={form[field]}
        onChange={(event) => setField(field, event.target.value)}
      />
    </label>
  )

  return (
    <div className="admin-modal-backdrop" onClick={onClose}>
      <section
        className="admin-modal admin-modal-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-user-form-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="admin-modal-header">
          <h2 id="admin-user-form-title">
            {mode === 'create' ? 'Create user' : 'Edit user'}
          </h2>
          <button
            type="button"
            className="admin-modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <form className="admin-form" onSubmit={review}>
          <div className="admin-form-grid">
            <div className="admin-form-column">
              {textField('fullName', 'Full name')}
              {textField('email', 'Email address', 'email')}
              {mode === 'create' && (
                <>
                  <label className="admin-checkbox admin-field-row">
                    <input
                      type="checkbox"
                      checked={form.sendSetupEmail}
                      onChange={(event) =>
                        setField('sendSetupEmail', event.target.checked)
                      }
                    />
                    <span className="admin-field-label">
                      Email an account setup link
                    </span>
                  </label>
                  {!form.sendSetupEmail &&
                    textField('password', 'Password', 'password')}
                </>
              )}
              <fieldset className="admin-field-row">
                <legend className="admin-field-label">Roles</legend>
                {assignable.map((role) => (
                  <label className="admin-checkbox" key={role.name}>
                    <input
                      type="checkbox"
                      checked={form.roles.includes(role.name)}
                      onChange={() => toggleRole(role.name)}
                    />
                    <span>{role.name}</span>
                  </label>
                ))}
              </fieldset>
              <label className="admin-checkbox admin-field-row">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(event) =>
                    setField('enabled', event.target.checked)
                  }
                />
                <span className="admin-field-label">Account enabled</span>
              </label>
            </div>
            <div className="admin-form-column admin-permissions-column">
              <RolePermissionSummary permissions={effective} />
            </div>
          </div>
          {error && (
            <p className="admin-message admin-message-error" role="alert">
              {error}
            </p>
          )}
          <div className="admin-form-actions">
            <button
              type="button"
              className="admin-btn-outline"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="admin-btn-primary"
              disabled={saving}
            >
              {saving ? 'Saving…' : 'Review & save'}
            </button>
          </div>
        </form>
      </section>
      {confirmOpen && (
        <AdminConfirmDialog
          open
          title="Confirm save user"
          message={`Save “${form.email}” with roles: ${form.roles.join(', ')}?`}
          confirmLabel="Save"
          cancelLabel="Cancel"
          danger={false}
          onConfirm={save}
          onCancel={() => setConfirmOpen(false)}
        />
      )}
    </div>
  )
}
