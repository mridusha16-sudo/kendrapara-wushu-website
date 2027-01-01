import { useState } from 'react'
import { sendJson } from './adminApi.js'

export default function AdminLogin({ onLogin }) {
  const [screen, setScreen] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [totpCode, setTotpCode] = useState('')
  const [setup, setSetup] = useState(null)
  const [enrolmentCode, setEnrolmentCode] = useState('')
  const [notice, setNotice] = useState('')

  async function submitLogin(event) {
    event.preventDefault()
    setNotice('')
    const result = await onLogin({ email, password })
    if (result?.code === 'MFA_SETUP_REQUIRED') {
      setSetup(result)
      setScreen('setup')
    } else if (result?.code === 'MFA_REQUIRED') {
      setScreen('mfa')
    } else if (result?.code === 'MFA_ENROLMENT_CODE_REQUIRED') {
      setScreen('enrol')
    } else if (result?.error) {
      setNotice(result.error)
    }
  }

  function togglePassword() {
    setShowPassword((prev) => !prev)
  }

  async function submitMfa(event) {
    event.preventDefault()
    setNotice('')
    const result = await onLogin({ email, password, totpCode })
    if (result?.code === 'MFA_SETUP_REQUIRED') {
      setSetup(result)
      setScreen('setup')
    } else if (result?.error) {
      setNotice(result.error)
    }
  }

  async function submitEnrolment(event) {
    event.preventDefault()
    setNotice('')
    const result = await onLogin({
      email,
      password,
      enrolmentCode: enrolmentCode.trim(),
    })
    if (result?.code === 'MFA_SETUP_REQUIRED') {
      setSetup(result)
      setEnrolmentCode('')
      setTotpCode('')
      setScreen('setup')
    } else if (result?.error) {
      setNotice(result.error)
    }
  }

  async function verifySetup(event) {
    event.preventDefault()
    setNotice('')
    try {
      await sendJson('/api/auth/mfa/bootstrap/verify', 'POST', {
        setupToken: setup.setupToken,
        code: totpCode,
      })
      setSetup(null)
      setScreen('login')
      setTotpCode('')
      setNotice(
        'Multi-factor authentication is now set up. Please sign in again.',
      )
    } catch (failure) {
      setNotice(failure.message)
    }
  }

  async function requestReset(event) {
    event.preventDefault()
    setNotice('')
    try {
      await sendJson('/api/auth/request-reset', 'POST', { email })
      setNotice(
        'If the account is eligible and email delivery is configured, reset instructions will be sent.',
      )
    } catch (failure) {
      setNotice(failure.message)
    }
  }

  return (
    <main className="admin-login">
      <section className="admin-login-card">
        {screen === 'login' ? (
          <>
            <a className="admin-brand" href="/">
              Kendrapara District Wushu Association
            </a>
            <h1>Admin Login</h1>
            <p className="admin-login-subtitle">
              Sign in to manage website content
            </p>
            <form onSubmit={submitLogin}>
              <label>
                Email address
                <input
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>
              <label className="admin-password-label">
                Password
                <button
                  type="button"
                  className="admin-password-toggle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={togglePassword}
                >
                  <span className="admin-password-toggle-icon">
                    {showPassword ? 'Hide' : 'Show'}
                  </span>
                </button>
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </label>
              <button type="submit" className="admin-login-button">
                Sign in
              </button>
            </form>
            <p className="admin-forgot">
              <button
                type="button"
                className="admin-forgot-link"
                onClick={() => {
                  setNotice('')
                  setScreen('reset')
                }}
              >
                Forgot password?
              </button>
            </p>
            <p className="admin-authorised">Authorised personnel only</p>
            {notice && (
              <p role="alert" className="admin-error">
                {notice}
              </p>
            )}
          </>
        ) : screen === 'mfa' ? (
          <>
            <a className="admin-brand" href="/">
              Kendrapara District Wushu Association
            </a>
            <h1>Verify your identity</h1>
            <p className="admin-login-subtitle">
              Enter the six-digit code from your authenticator app
            </p>
            <form onSubmit={submitMfa}>
              <label>
                Authenticator code
                <input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxlength="6"
                  value={totpCode}
                  onChange={(event) =>
                    setTotpCode(event.target.value.replace(/\D/g, ''))
                  }
                  required
                />
              </label>
              <button type="submit" className="admin-login-button">
                Verify
              </button>
              <button
                type="button"
                className="admin-login-button admin-login-button-outline"
                onClick={() => setScreen('login')}
              >
                Back
              </button>
            </form>
            <p className="admin-login-subtitle">
              Lost your authenticator? Contact the platform operator.
            </p>
            {notice && (
              <p role="alert" className="admin-error">
                {notice}
              </p>
            )}
          </>
        ) : screen === 'enrol' ? (
          <>
            <a className="admin-brand" href="/">
              Kendrapara District Wushu Association
            </a>
            <h1>Enter your enrolment code</h1>
            <p className="admin-login-subtitle">
              Ask the platform operator for a code to set up multi-factor
              authentication.
            </p>
            <form onSubmit={submitEnrolment}>
              <label>
                Enrolment code
                <input
                  autoComplete="off"
                  value={enrolmentCode}
                  onChange={(event) => setEnrolmentCode(event.target.value)}
                  required
                />
              </label>
              <button type="submit" className="admin-login-button">
                Continue
              </button>
              <button
                type="button"
                className="admin-login-button admin-login-button-outline"
                onClick={() => setScreen('login')}
              >
                Back
              </button>
            </form>
            {notice && (
              <p role="alert" className="admin-error">
                {notice}
              </p>
            )}
          </>
        ) : screen === 'setup' ? (
          <>
            <a className="admin-brand" href="/">
              Kendrapara District Wushu Association
            </a>
            <h1>Set up multi-factor authentication</h1>
            <p className="admin-login-subtitle">
              Register this key in your authenticator app, then enter its
              current code.
            </p>
            <form onSubmit={verifySetup}>
              <code className="admin-secret">{setup?.secret}</code>
              <label>
                Authenticator code
                <input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxlength="6"
                  value={totpCode}
                  onChange={(event) =>
                    setTotpCode(event.target.value.replace(/\D/g, ''))
                  }
                  required
                />
              </label>
              <button type="submit" className="admin-login-button">
                Verify and continue
              </button>
            </form>
            {notice && (
              <p role="alert" className="admin-error">
                {notice}
              </p>
            )}
          </>
        ) : (
          <>
            <a className="admin-brand" href="/">
              Kendrapara District Wushu Association
            </a>
            <h1>Reset password</h1>
            <p className="admin-login-subtitle">
              Enter your registered email address
            </p>
            <form onSubmit={requestReset}>
              <label>
                Email address
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>
              <button type="submit" className="admin-login-button">
                Request reset link
              </button>
              <button
                type="button"
                className="admin-login-button admin-login-button-outline"
                onClick={() => setScreen('login')}
              >
                Return to sign in
              </button>
            </form>
            {notice && (
              <p role="alert" className="admin-error">
                {notice}
              </p>
            )}
          </>
        )}
      </section>
    </main>
  )
}
