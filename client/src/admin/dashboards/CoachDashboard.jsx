import { useDashboardStats } from '../useDashboardStats.js'
import AdminSkeleton from '../components/AdminSkeleton.jsx'
import AdminEmptyState from '../components/AdminEmptyState.jsx'
import AdminDashboardError from '../components/AdminDashboardError.jsx'
import AdminPageHeader from '../components/AdminPageHeader.jsx'

const moduleStats = [
  {
    key: 'events',
    label: 'Events',
    endpoint: '/api/admin/content/events',
    permission: 'events.view',
    icon: 'calendar',
  },
  {
    key: 'medals',
    label: 'Achievements',
    endpoint: '/api/admin/content/medals',
    permission: 'medals.view',
    icon: 'award',
  },
]

const coachActions = [
  {
    key: 'events',
    label: 'View Events',
    icon: 'calendar',
    permission: 'events.view',
  },
  {
    key: 'medals',
    label: 'View Achievements',
    icon: 'award',
    permission: 'medals.view',
  },
]

export default function CoachDashboard({ permissions }) {
  const { stats, total, loading, error, retry } = useDashboardStats(
    moduleStats,
    permissions,
  )

  if (loading)
    return (
      <section className="admin-page">
        <div className="admin-dashboard-loading">
          <AdminSkeleton count={2} />
        </div>
      </section>
    )

  const visible = moduleStats.filter((m) => permissions.includes(m.permission))

  const icons = {
    calendar: (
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
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
    award: (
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
        <circle cx="12" cy="8" r="7" />
        <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
      </svg>
    ),
  }

  return (
    <section className="admin-page">
      <AdminPageHeader
        title="Coaching Overview"
        subtitle="Manage events and athlete achievements"
      />
      <AdminDashboardError error={error} onRetry={retry} />
      <div className="admin-stat-grid">
        <div className="admin-stat-card admin-stat-total">
          <div className="admin-stat-value">{total ?? '—'}</div>
          <div className="admin-stat-label">Total records</div>
          <div className="admin-stat-desc">Events and achievements</div>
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
          {coachActions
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
          title="No coaching modules available."
          description="Your role does not have permission to view any coaching modules."
          icon="inbox"
        />
      )}
    </section>
  )
}
