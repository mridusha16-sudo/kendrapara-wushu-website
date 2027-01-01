import { useDashboardStats } from '../useDashboardStats.js'
import AdminSkeleton from '../components/AdminSkeleton.jsx'
import AdminEmptyState from '../components/AdminEmptyState.jsx'
import AdminDashboardError from '../components/AdminDashboardError.jsx'
import AdminPageHeader from '../components/AdminPageHeader.jsx'

const moduleStats = [
  {
    key: 'messages',
    label: 'Enquiries',
    endpoint: '/api/auth/messages',
    permission: 'messages.view',
    icon: 'mail',
  },
  {
    key: 'news',
    label: 'News Items',
    endpoint: '/api/admin/content/news',
    permission: 'news.view',
    icon: 'newspaper',
  },
  {
    key: 'faqs',
    label: 'FAQs',
    endpoint: '/api/admin/content/faqs',
    permission: 'faqs.view',
    icon: 'help-circle',
  },
]

const officeActions = [
  {
    key: 'messages',
    label: 'View Enquiries',
    icon: 'mail',
    permission: 'messages.view',
  },
  {
    key: 'news',
    label: 'View News',
    icon: 'newspaper',
    permission: 'news.view',
  },
  {
    key: 'faqs',
    label: 'View FAQs',
    icon: 'help-circle',
    permission: 'faqs.view',
  },
]

export default function OfficeHelperDashboard({ permissions }) {
  const { stats, total, loading, error, retry } = useDashboardStats(
    moduleStats,
    permissions,
  )

  if (loading)
    return (
      <section className="admin-page">
        <div className="admin-dashboard-loading">
          <AdminSkeleton count={3} />
        </div>
      </section>
    )

  const visible = moduleStats.filter((m) => permissions.includes(m.permission))

  const icons = {
    mail: (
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
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2" />
        <polyline points="22 6 12 13 2 6" />
      </svg>
    ),
    newspaper: (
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
        <rect x="8" y="2" width="12" height="20" />
        <line x1="8" y1="6" x2="20" y2="6" />
        <line x1="16" y1="2" x2="16" y2="20" />
        <line x1="12" y1="18" x2="12" y2="18" />
      </svg>
    ),
    'help-circle': (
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
        <circle cx="12" cy="12" r="10" />
        <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
        <path d="M12 17h.01" />
      </svg>
    ),
  }

  return (
    <section className="admin-page">
      <AdminPageHeader
        title="Office Overview"
        subtitle="Manage enquiries, news, and FAQs"
      />
      <AdminDashboardError error={error} onRetry={retry} />
      <div className="admin-stat-grid">
        <div className="admin-stat-card admin-stat-total">
          <div className="admin-stat-value">{total ?? '—'}</div>
          <div className="admin-stat-label">Total records</div>
          <div className="admin-stat-desc">Enquiries, news, and FAQs</div>
        </div>
        {visible.map((m) => {
          const Icon = icons[m.icon] || <span>{m.icon}</span>
          return (
            <div key={m.key} className="admin-stat-card">
              <div className="admin-stat-icon">{Icon}</div>
              <div className="admin-stat-value">{stats[m.key] ?? '—'}</div>
              <div className="admin-stat-label">{m.label}</div>
            </div>
          )
        })}
      </div>
      <div className="admin-dashboard-actions">
        <h2 className="admin-dashboard-section-title">Quick Actions</h2>
        <div className="admin-action-grid">
          {officeActions
            .filter((a) => permissions.includes(a.permission))
            .map((a) => {
              const Icon = icons[a.icon] || <span>{a.icon}</span>
              return (
                <a
                  key={a.key}
                  href={`#/${a.key}`}
                  className="admin-action-card"
                  onClick={(e) => {
                    e.preventDefault()
                    window.dispatchEvent(
                      new CustomEvent('admin:navigate', { detail: a.key }),
                    )
                  }}
                >
                  <span className="admin-action-icon">{Icon}</span>
                  <span className="admin-action-label">{a.label}</span>
                </a>
              )
            })}
        </div>
      </div>
      {visible.length === 0 && (
        <AdminEmptyState
          title="No office modules available."
          description="Your role does not have permission to view any office modules."
          icon="inbox"
        />
      )}
    </section>
  )
}
