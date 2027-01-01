import { useDashboardStats } from '../useDashboardStats.js'
import AdminSkeleton from '../components/AdminSkeleton.jsx'
import AdminEmptyState from '../components/AdminEmptyState.jsx'
import AdminDashboardError from '../components/AdminDashboardError.jsx'
import AdminPageHeader from '../components/AdminPageHeader.jsx'
import { dashboardIcons } from '../dashboardIcons.jsx'

const moduleStats = [
  {
    key: 'sponsors',
    label: 'Sponsors',
    endpoint: '/api/admin/content/sponsors',
    permission: 'sponsors.view',
    icon: 'handshake',
  },
  {
    key: 'dojos',
    label: 'Dojos',
    endpoint: '/api/admin/content/dojos',
    permission: 'dojos.view',
    icon: 'building',
  },
  {
    key: 'events',
    label: 'Events',
    endpoint: '/api/admin/content/events',
    permission: 'events.view',
    icon: 'calendar',
  },
  {
    key: 'teachers',
    label: 'Teachers',
    endpoint: '/api/admin/content/teachers',
    permission: 'teachers.view',
    icon: 'user',
  },
  {
    key: 'news',
    label: 'News Items',
    endpoint: '/api/admin/content/news',
    permission: 'news.view',
    icon: 'newspaper',
  },
  {
    key: 'announcements',
    label: 'Announcements',
    endpoint: '/api/admin/content/announcements',
    permission: 'announcements.view',
    icon: 'megaphone',
  },
  {
    key: 'medals',
    label: 'Achievements',
    endpoint: '/api/admin/content/medals',
    permission: 'medals.view',
    icon: 'award',
  },
  {
    key: 'testimonials',
    label: 'Testimonials',
    endpoint: '/api/admin/content/testimonials',
    permission: 'testimonials.view',
    icon: 'quote',
  },
  {
    key: 'photos',
    label: 'Gallery Photos',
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
  {
    key: 'faqs',
    label: 'FAQs',
    endpoint: '/api/admin/content/faqs',
    permission: 'faqs.view',
    icon: 'help-circle',
  },
  {
    key: 'albums',
    label: 'Albums',
    endpoint: '/api/admin/content/albums',
    permission: 'albums.view',
    icon: 'folder',
  },
]

const assocActions = [
  {
    key: 'news',
    label: 'View News',
    icon: 'newspaper',
    permission: 'news.view',
  },
  {
    key: 'events',
    label: 'View Events',
    icon: 'calendar',
    permission: 'events.view',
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
  {
    key: 'dojos',
    label: 'View Dojos',
    icon: 'building',
    permission: 'dojos.view',
  },
  {
    key: 'teachers',
    label: 'View Teachers',
    icon: 'user',
    permission: 'teachers.view',
  },
  {
    key: 'sponsors',
    label: 'View Sponsors',
    icon: 'handshake',
    permission: 'sponsors.view',
  },
  {
    key: 'messages',
    label: 'View Enquiries',
    icon: 'mail',
    permission: 'messages.view',
  },
]

export default function AssociationAdminDashboard({ permissions }) {
  const { stats, total, loading, error, retry } = useDashboardStats(
    moduleStats,
    permissions,
  )

  if (loading)
    return (
      <section className="admin-page">
        <div className="admin-dashboard-loading">
          <AdminSkeleton count={5} />
        </div>
      </section>
    )

  const visible = moduleStats.filter((m) => permissions.includes(m.permission))
  const icons = dashboardIcons

  return (
    <section className="admin-page">
      <AdminPageHeader
        title="Association Overview"
        subtitle="Manage website content, media, events, and enquiries"
      />
      <AdminDashboardError error={error} onRetry={retry} />
      <div className="admin-stat-grid">
        <div className="admin-stat-card admin-stat-total">
          <div className="admin-stat-value">{total ?? '—'}</div>
          <div className="admin-stat-label">Total records</div>
          <div className="admin-stat-desc">Across all content modules</div>
        </div>
        {visible.map((m) => {
          const Icon = icons[m.icon]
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
          {assocActions
            .filter((a) => permissions.includes(a.permission))
            .map((a) => {
              const Icon = icons[a.icon]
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
          title="No modules available."
          description="Your role does not have permission to view any content modules."
          icon="inbox"
        />
      )}
    </section>
  )
}
