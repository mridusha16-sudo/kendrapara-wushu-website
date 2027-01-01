export default function AdminUserProfile({ account, sidebarOpen, onLogout }) {
  const roleLabel = account.isPlatformAdmin
    ? 'Platform Admin'
    : account.role
      ? account.role.charAt(0).toUpperCase() + account.role.slice(1)
      : 'User'

  return (
    <div className="admin-user-profile">
      <div className="admin-user-info">
        <span className="admin-user-email">{account.email}</span>
        <span className="admin-user-role">{roleLabel}</span>
      </div>
      <button type="button" className="admin-logout-btn" onClick={onLogout}>
        {sidebarOpen ? 'Log out' : ''}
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
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="10" y1="12" x2="21" y2="12" />
        </svg>
      </button>
    </div>
  )
}
