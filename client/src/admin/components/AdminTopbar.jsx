import { useState } from 'react'
import { requestJson } from '../adminApi.js'

export default function AdminTopbar({
  sidebarOpen,
  toggleRef,
  onToggleSidebar,
  activeGroup,
  activeItem,
  section,
  account,
  onVisitSite,
}) {
  const [mfaStatus, setMfaStatus] = useState(null)
  const [loadingMfa, setLoadingMfa] = useState(false)
  const [mfaError, setMfaError] = useState('')
  const canViewMfaStatus = account?.permissions?.includes('platform.admin.mfa')

  async function checkPlatformAdminMfa() {
    setLoadingMfa(true)
    setMfaError('')
    try {
      const result = await requestJson(
        '/api/admin/check-platform-admin-mfa-status',
      )
      if (
        typeof result?.isPlatformAdmin !== 'boolean' ||
        (result.isPlatformAdmin && typeof result.mfaEnabled !== 'boolean')
      ) {
        throw new Error('Invalid MFA status response.')
      }
      setMfaStatus(result)
    } catch (error) {
      console.error('Failed to check MFA status', error)
      setMfaError('MFA status is currently unavailable.')
    } finally {
      setLoadingMfa(false)
    }
  }

  return (
    <header className="admin-topbar">
      <div className="admin-topbar-left">
        <button
          type="button"
          ref={toggleRef}
          className="admin-topbar-toggle"
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          aria-controls="admin-sidebar"
          aria-expanded={sidebarOpen}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="3" y1="15" x2="21" y2="15" />
            <line x1="3" y1="9" x2="21" y2="9" />
            <line x1="3" y1="3" x2="21" y2="3" />
          </svg>
        </button>
        {sidebarOpen && activeGroup && activeItem && (
          <div className="admin-breadcrumbs">
            <a
              href="#/dashboard"
              className="admin-breadcrumb-link"
              onClick={(e) => {
                e.preventDefault()
                window.dispatchEvent(
                  new CustomEvent('admin:navigate', { detail: 'dashboard' }),
                )
              }}
            >
              Dashboard
            </a>
            <span className="admin-breadcrumb-separator">/</span>
            <span className="admin-breadcrumb-current">
              {activeGroup.label}
            </span>
            <span className="admin-breadcrumb-separator">/</span>
            <span className="admin-breadcrumb-current">{activeItem.label}</span>
          </div>
        )}
      </div>
      <div className="admin-topbar-right">
        {canViewMfaStatus && section === 'dashboard' && (
          <div className="admin-mfa-status-panel">
            {mfaStatus?.isPlatformAdmin === true ? (
              <p
                className={
                  mfaStatus.mfaEnabled ? 'mfa-enabled' : 'mfa-disabled'
                }
                role="status"
              >
                Platform Admin MFA:{' '}
                {mfaStatus.mfaEnabled ? 'Enabled' : 'Disabled'}
              </p>
            ) : mfaStatus ? (
              <p className="admin-mfa-error" role="status">
                Platform Admin status could not be confirmed.
              </p>
            ) : (
              <button
                type="button"
                className="admin-mfa-check-btn"
                onClick={checkPlatformAdminMfa}
                disabled={loadingMfa}
              >
                {loadingMfa ? 'Checking MFA…' : 'Check MFA status'}
              </button>
            )}
            {mfaError && (
              <p className="admin-mfa-error" role="alert">
                {mfaError}
              </p>
            )}
          </div>
        )}

        <button
          type="button"
          className="admin-visit-site"
          onClick={onVisitSite}
        >
          Open visitor website
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="18" y1="13" x2="21" y2="13" />
            <polyline points="18 5 12 9 18 13" />
            <polyline points="10 3 6 5 6 21" />
            <path d="M18 13a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2" />
          </svg>
        </button>
      </div>
    </header>
  )
}
