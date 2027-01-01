import { useCallback } from 'react'
import AdminNavGroup from './AdminNavGroup.jsx'
import AdminUserProfile from './AdminUserProfile.jsx'
import { menuGroups } from '../menuConfig.js'

export default function AdminSidebar({
  account,
  sidebarOpen,
  permissions,
  section,
  onSelect,
  onLogout,
  onToggle,
}) {
  const handleToggle = useCallback(() => onToggle(), [onToggle])

  return (
    <aside
      id="admin-sidebar"
      className={`admin-sidebar ${sidebarOpen ? '' : 'admin-sidebar-collapsed'}`}
    >
      <div className="admin-brand-wrapper">
        <a
          className="admin-brand"
          href="/"
          onClick={() => {
            onSelect('dashboard')
            handleToggle()
          }}
        >
          <span className="admin-brand-icon">KW</span>
          <span className="admin-brand-text">Kendrapara Wushu</span>
        </a>
        {sidebarOpen && (
          <button
            type="button"
            className="admin-sidebar-toggle"
            onClick={handleToggle}
            aria-label="Collapse sidebar"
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
              <line x1="18" y1="15" x2="6" y2="15" />
              <line x1="18" y1="9" x2="6" y2="9" />
              <line x1="18" y1="3" x2="6" y2="3" />
            </svg>
          </button>
        )}
      </div>
      <nav aria-label="Admin navigation">
        {menuGroups.map((group) => (
          <AdminNavGroup
            key={group.label}
            group={group}
            sidebarOpen={sidebarOpen}
            permissions={permissions}
            section={section}
            onSelect={onSelect}
          />
        ))}
      </nav>
      <AdminUserProfile
        account={account}
        sidebarOpen={sidebarOpen}
        onLogout={onLogout}
      />
    </aside>
  )
}
