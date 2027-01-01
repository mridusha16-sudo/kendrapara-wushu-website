import { useDashboardStats } from '../useDashboardStats.js'
import AdminSkeleton from '../components/AdminSkeleton.jsx'
import AdminEmptyState from '../components/AdminEmptyState.jsx'
import AdminDashboardError from '../components/AdminDashboardError.jsx'
import AdminPageHeader from '../components/AdminPageHeader.jsx'

const moduleStats = [
  {
    key: 'albums',
    label: 'Albums',
    endpoint: '/api/admin/content/albums',
    permission: 'albums.view',
    icon: 'folder',
  },
  {
    key: 'subalbums',
    label: 'Sub-albums',
    endpoint: '/api/admin/content/subalbums',
    permission: 'subalbums.view',
    icon: 'layers',
  },
  {
    key: 'photos',
    label: 'Photographs',
    endpoint: '/api/admin/content/photos',
    permission: 'photos.view',
    icon: 'image',
  },
  {
    key: 'videos',
    label: 'Videos',
    endpoint: '/api/admin/content/videos',
    permission: 'videos.view',
    icon: 'video',
  },
]

const mediaActions = [
  {
    key: 'albums',
    label: 'View Albums',
    icon: 'folder',
    permission: 'albums.view',
  },
  {
    key: 'photos',
    label: 'View Photographs',
    icon: 'image',
    permission: 'photos.view',
  },
  {
    key: 'videos',
    label: 'View Videos',
    icon: 'video',
    permission: 'videos.view',
  },
]

export default function MediaVolunteerDashboard({ permissions }) {
  const { stats, total, loading, error, retry } = useDashboardStats(
    moduleStats,
    permissions,
  )

  if (loading)
    return (
      <section className="admin-page">
        <div className="admin-dashboard-loading">
          <AdminSkeleton count={4} />
        </div>
      </section>
    )

  const visible = moduleStats.filter((m) => permissions.includes(m.permission))

  const icons = {
    folder: (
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
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 2h9a2 2 0 0 1 2 2z" />
      </svg>
    ),
    layers: (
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
        <polygon points="12 2 2 7 12 12 22 7 12 2" />
        <polyline points="2 17 12 22 22 17" />
        <polyline points="2 12 12 17 22 12" />
      </svg>
    ),
    image: (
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
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <polyline points="21 15 16 10 5 21" />
      </svg>
    ),
    video: (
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
        <polygon points="23 7 16 12 23 17 23 7" />
        <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
      </svg>
    ),
  }

  return (
    <section className="admin-page">
      <AdminPageHeader
        title="Media Library"
        subtitle="Manage albums, photographs, and videos"
      />
      <AdminDashboardError error={error} onRetry={retry} />
      <div className="admin-stat-grid">
        <div className="admin-stat-card admin-stat-total">
          <div className="admin-stat-value">{total ?? '—'}</div>
          <div className="admin-stat-label">Total media items</div>
          <div className="admin-stat-desc">Albums, photos, and videos</div>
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
          {mediaActions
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
          title="No media modules available."
          description="Your role does not have permission to view any media modules."
          icon="inbox"
        />
      )}
    </section>
  )
}
