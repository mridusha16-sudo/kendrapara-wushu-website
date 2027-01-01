import { useCallback, useEffect, useState } from 'react'
import { requestJson, sendJson } from '../adminApi.js'
import UserForm from './UserForm.jsx'
import AdminEmptyState from './AdminEmptyState.jsx'

export default function UserManagement({
  actorEmail,
  permissions: actorPermissions,
  addNotification,
}) {
  const [users, setUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState('create')
  const [editing, setEditing] = useState(null)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('info')
  const [searchInput, setSearchInput] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [usersResult, firstRolePage] = await Promise.all([
        requestJson(
          `/api/auth/users?page=${page}${query ? `&q=${encodeURIComponent(query)}` : ''}`,
        ),
        requestJson('/api/auth/roles?page=1'),
      ])
      setUsers(usersResult.items || [])
      setTotal(usersResult.total || 0)
      const rolePages = await Promise.all(
        Array.from(
          { length: Math.max(0, Math.ceil(firstRolePage.total / 20) - 1) },
          (_, index) => requestJson(`/api/auth/roles?page=${index + 2}`),
        ),
      )
      setRoles([
        ...(firstRolePage.items || []),
        ...rolePages.flatMap((result) => result.items || []),
      ])
    } catch (failure) {
      setError(failure.message || 'Unable to load users and roles.')
    } finally {
      setLoading(false)
    }
  }, [page, query])

  useEffect(() => {
    load()
  }, [load])

  const startCreate = useCallback(() => {
    setMode('create')
    setEditing(null)
    setMessage('')
    setOpen(true)
  }, [])

  const startEdit = useCallback((user) => {
    setMode('edit')
    setEditing(user)
    setMessage('')
    setOpen(true)
  }, [])

  const toggleUser = async (user) => {
    if (
      !window.confirm(
        `\u201c${user.email}\u201d will be ${!user.enabled ? 'enabled' : 'disabled'}. Continue?`,
      )
    )
      return
    try {
      await sendJson(`/api/auth/users/${user.id}/enabled`, 'PATCH', {
        enabled: !user.enabled,
      })
      addNotification({
        type: 'success',
        message: `User ${!user.enabled ? 'enabled' : 'disabled'} successfully.`,
      })
      await load()
    } catch (failure) {
      setError(failure.message || 'Unable to change user status.')
    }
  }

  const handleSave = useCallback(async () => {
    await load()
    setOpen(false)
    setMessage('User saved successfully.')
    setMessageType('success')
    addNotification({ type: 'success', message: 'User saved successfully.' })
  }, [load])

  const removeUser = async (user) => {
    if (
      !window.confirm(
        `Delete “${user.fullName || user.email}”? This cannot be undone.`,
      )
    )
      return
    try {
      await requestJson(`/api/auth/users/${user.id}`, { method: 'DELETE' })
      addNotification({
        type: 'success',
        message: 'User deleted successfully.',
      })
      if (users.length === 1 && page > 1) setPage(page - 1)
      else await load()
    } catch (failure) {
      setError(failure.message || 'Unable to delete user.')
    }
  }

  if (loading)
    return (
      <div className="admin-loading-state">
        <p>Loading users and rolesâ€¦</p>
      </div>
    )

  if (error && !users.length && !roles.length) {
    return (
      <div className="admin-empty-state">
        <h3 className="admin-empty-title">Unable to load user management</h3>
        <p className="admin-empty-desc">{error}</p>
      </div>
    )
  }

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <span>User Management</span>
          <h1>Users &amp; Permissions</h1>
        </div>
        <button
          type="button"
          className="admin-btn-primary"
          onClick={startCreate}
          disabled={!actorPermissions.includes('users.manage')}
        >
          Add user
        </button>
      </div>
      {message && (
        <p
          className={`admin-message admin-message-${messageType}`}
          role="alert"
          aria-live="polite"
        >
          {message}
        </p>
      )}
      {error && (
        <p className="admin-message admin-message-error" role="alert">
          {error}
        </p>
      )}
      <label className="admin-search">
        Search users
        <input
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              setPage(1)
              setQuery(searchInput.trim())
            }
          }}
        />
      </label>
      {users.length ? (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Effective permissions</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const effective = user.effectivePermissions || []
              return (
                <tr key={user.id}>
                  <td>{user.fullName || '\u2014'}</td>
                  <td>{user.email}</td>
                  <td>
                    {(user.roles?.length ? user.roles : [user.role]).join(', ')}
                  </td>
                  <td>
                    <span
                      className={`admin-badge ${
                        user.enabled
                          ? 'admin-badge-active'
                          : 'admin-badge-disabled'
                      }`}
                    >
                      {user.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </td>
                  <td className="admin-permissions-summary">
                    {effective.length === 0
                      ? 'None'
                      : `${effective.length} permission${effective.length !== 1 ? 's' : ''}`}
                  </td>
                  <td>
                    {user.isPlatformAdmin || user.email === actorEmail ? (
                      <span>Protected account</span>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="admin-btn-outline"
                          onClick={() => startEdit(user)}
                          title="Edit user"
                        >
                          Edit
                        </button>{' '}
                        <button
                          type="button"
                          className="admin-btn-outline"
                          onClick={() => toggleUser(user)}
                          title={user.enabled ? 'Disable user' : 'Enable user'}
                        >
                          {user.enabled ? 'Disable' : 'Enable'}
                        </button>{' '}
                        <button
                          type="button"
                          className="admin-btn-danger"
                          onClick={() => removeUser(user)}
                          title="Delete user"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      ) : (
        <AdminEmptyState
          title="No users found."
          description="Create the first administrator account."
          actionLabel="Add user"
          onAction={startCreate}
          icon="users"
        />
      )}
      {total > 20 && (
        <div className="admin-pagination">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span>
            Page {page} of {Math.ceil(total / 20)}
          </span>
          <button
            disabled={page * 20 >= total}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
      {open && (
        <UserForm
          mode={mode}
          user={editing}
          roles={roles}
          onSave={handleSave}
          onClose={() => setOpen(false)}
        />
      )}
    </section>
  )
}
