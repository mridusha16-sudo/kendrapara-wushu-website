import { useEffect, useMemo, useRef, useState } from 'react'
import AdminLogin from './AdminLogin.jsx'
import AdminDashboard from './AdminDashboard.jsx'
import AdminWorkspace from './AdminWorkspace.jsx'
import { requestJson, sendJson } from './adminApi.js'
import { menuGroups, menuItemConfig } from './menuConfig.js'
import AdminSidebar from './components/AdminSidebar.jsx'
import AdminTopbar from './components/AdminTopbar.jsx'
import AdminNotifications from './components/AdminNotifications.jsx'
import './admin.css'
import './admin-layout.css'
import './admin-extras.css'
import './admin-components.css'
import './admin-login.css'
import './admin-dashboard.css'

export default function AdminApp() {
  const [account, setAccount] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sessionError, setSessionError] = useState(false)
  const [section, setSection] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 760)
  const [notifications, setNotifications] = useState([])
  const menuToggleRef = useRef(null)
  const resetToken = new URLSearchParams(window.location.search).get('token')
  const setupToken =
    new URLSearchParams(window.location.search).get('setup') === '1'

  useEffect(() => {
    checkSession()
  }, [])

  async function checkSession() {
    setLoading(true)
    setSessionError(false)
    try {
      setAccount(await requestJson('/api/auth/me'))
    } catch (error) {
      if (error.status === 401) setAccount(null)
      else {
        console.error('Unable to verify admin session', error)
        setSessionError(true)
      }
    } finally {
      setLoading(false)
    }
  }

  const permissions = useMemo(
    () => new Set(account?.permissions || []),
    [account],
  )

  useEffect(() => {
    function handleNavigate(event) {
      const target = event?.detail
      if (!target) return
      const cfg = menuItemConfig[target]
      if (target !== 'dashboard' && target !== 'account') {
        if (!cfg || (cfg.permission && !permissions.has(cfg.permission))) return
      }
      setSection(target)
      if (window.innerWidth <= 760) {
        setSidebarOpen(false)
        menuToggleRef.current?.focus()
      }
    }
    window.addEventListener('admin:navigate', handleNavigate)
    return () => window.removeEventListener('admin:navigate', handleNavigate)
  }, [permissions])

  const menu = useMemo(() => {
    return menuGroups.map((group) => ({
      ...group,
      items: group.items
        .map((key) => {
          const cfg = menuItemConfig[key]
          if (!cfg) return null
          if (cfg.permission && !permissions.has(cfg.permission)) return null
          return { key, ...cfg }
        })
        .filter(Boolean),
    }))
  }, [permissions])

  const activeGroup = menu.find((g) =>
    g.items.some((item) => item.key === section),
  )
  const activeItem = menuItemConfig[section]

  async function handleLogin(credentials) {
    try {
      const result = await sendJson('/api/auth/login', 'POST', credentials)
      setAccount(await requestJson('/api/auth/me'))
      return result
    } catch (error) {
      if (
        error.code === 'MFA_SETUP_REQUIRED' ||
        error.code === 'MFA_REQUIRED' ||
        error.code === 'MFA_ENROLMENT_CODE_REQUIRED'
      ) {
        return error.payload
      }
      return { error: error.message }
    }
  }

  async function logout() {
    try {
      await sendJson('/api/auth/logout', 'POST', {})
    } catch (error) {
      console.error('Admin logout failed', error)
      addNotification({
        type: 'error',
        message: 'Unable to sign out. Please try again.',
      })
      return
    }
    setAccount(null)
    setSection('dashboard')
    setSidebarOpen(window.innerWidth > 760)
    addNotification({ type: 'info', message: 'Signed out successfully.' })
  }

  function navigateTo(key) {
    setSection(key)
    if (window.innerWidth <= 760) {
      setSidebarOpen(false)
      menuToggleRef.current?.focus()
    }
  }

  function addNotification({ type = 'info', message, duration = 5000 }) {
    const id = Date.now() + Math.random()
    setNotifications((current) => [...current, { id, type, message }])
    if (duration > 0) {
      setTimeout(() => {
        setNotifications((current) => current.filter((n) => n.id !== id))
      }, duration)
    }
  }

  function removeNotification(id) {
    setNotifications((current) => current.filter((n) => n.id !== id))
  }

  if (loading)
    return (
      <main className="admin-login">
        <p>Checking your session…</p>
      </main>
    )
  if (!account && resetToken)
    return <AdminPasswordReset token={resetToken} setup={setupToken} />
  if (sessionError)
    return (
      <main className="admin-login">
        <p role="alert">Unable to verify your session. Please try again.</p>
        <button type="button" onClick={checkSession}>
          Retry
        </button>
      </main>
    )
  if (!account) return <AdminLogin onLogin={handleLogin} />

  return (
    <div
      className={`admin-shell ${sidebarOpen ? '' : 'admin-shell-sidebar-collapsed'}`}
    >
      <AdminSidebar
        account={account}
        sidebarOpen={sidebarOpen}
        permissions={permissions}
        section={section}
        onSelect={navigateTo}
        onLogout={logout}
        onToggle={() => {
          setSidebarOpen((prev) => !prev)
          if (window.innerWidth <= 760 && sidebarOpen)
            menuToggleRef.current?.focus()
        }}
      />
      <main
        className={`admin-main ${sidebarOpen ? '' : 'admin-main-expanded'}`}
      >
        <AdminTopbar
          sidebarOpen={sidebarOpen}
          toggleRef={menuToggleRef}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          activeGroup={activeGroup}
          activeItem={activeItem}
          section={section}
          account={account}
          onVisitSite={() => {
            window.location.assign('/')
          }}
        />
        <AdminNotifications
          notifications={notifications}
          onDismiss={removeNotification}
        />
        <section className="admin-page">
          {section === 'dashboard' ? (
            <AdminDashboard
              account={account}
              permissions={account.permissions || []}
            />
          ) : section === 'account' ? (
            <AdminAccountPanel addNotification={addNotification} />
          ) : (
            <AdminWorkspace
              section={section}
              actorEmail={account.email}
              permissions={account.permissions || []}
              addNotification={addNotification}
            />
          )}
        </section>
      </main>
    </div>
  )
}

function AdminAccountPanel({ addNotification }) {
  const [message, setMessage] = useState('')
  async function changePassword(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const currentPassword = String(form.get('currentPassword') || '')
    const newPassword = String(form.get('newPassword') || '')
    if (newPassword !== form.get('confirmPassword'))
      return setMessage('New passwords do not match.')
    try {
      await sendJson('/api/auth/change-password', 'POST', {
        currentPassword,
        newPassword,
      })
      setMessage('Password changed. Sign in again with the new password.')
      addNotification({
        type: 'success',
        message: 'Password changed successfully.',
      })
      event.currentTarget.reset()
      window.setTimeout(() => window.location.assign('/admin'), 800)
    } catch (failure) {
      setMessage(failure.message)
      addNotification({ type: 'error', message: failure.message })
    }
  }
  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <span>My Account</span>
        <h1>Account Settings</h1>
      </div>
      <form className="admin-form" onSubmit={changePassword}>
        <label>
          Current password
          <input name="currentPassword" type="password" required />
        </label>
        <label>
          New password
          <input name="newPassword" type="password" minLength={12} required />
        </label>
        <label>
          Confirm new password
          <input
            name="confirmPassword"
            type="password"
            minLength={12}
            required
          />
        </label>
        <button type="submit" className="admin-btn-primary">
          Change password
        </button>
        {message && (
          <p role="status" className="admin-message admin-message-success">
            {message}
          </p>
        )}
      </form>
    </section>
  )
}

function AdminPasswordReset({ token, setup }) {
  const [message, setMessage] = useState('')
  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const newPassword = String(form.get('newPassword') || '')
    if (newPassword !== form.get('confirmPassword')) {
      setMessage('New passwords do not match.')
      return
    }
    try {
      await sendJson(
        setup ? '/api/auth/setup-account' : '/api/auth/reset-password',
        'POST',
        { token, newPassword },
      )
      setMessage(
        setup
          ? 'Account set up. Returning to sign in…'
          : 'Password updated. Returning to sign in…',
      )
      window.setTimeout(() => window.location.assign('/admin'), 800)
    } catch (error) {
      setMessage(error.message)
    }
  }
  return (
    <main className="admin-login">
      <section className="admin-login-card">
        <a className="admin-brand" href="/">
          Kendrapara District Wushu Association
        </a>
        <h1>{setup ? 'Set up your account' : 'Choose a new password'}</h1>
        <form onSubmit={submit}>
          <label>
            New password
            <input name="newPassword" type="password" minLength={12} required />
          </label>
          <label>
            Confirm new password
            <input
              name="confirmPassword"
              type="password"
              minLength={12}
              required
            />
          </label>
          <button type="submit" className="admin-login-button">
            {setup ? 'Set up account' : 'Update password'}
          </button>
          {message && (
            <p role="status" className="admin-message admin-message-success">
              {message}
            </p>
          )}
        </form>
      </section>
    </main>
  )
}
