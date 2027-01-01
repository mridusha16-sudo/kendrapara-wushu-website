export default function AdminEmptyState({
  title = 'No records available.',
  description,
  actionLabel,
  onAction,
  icon = 'inbox',
}) {
  const icons = {
    inbox: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <polyline points="7 9 12 13 19 9" />
        <path d="M20 6h-6l-2 2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2" />
      </svg>
    ),
    users: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  }

  const Icon = icons[icon] || icons.inbox

  return (
    <div className="admin-empty-state">
      <div className="admin-empty-icon">{Icon}</div>
      <h3 className="admin-empty-title">{title}</h3>
      {description && <p className="admin-empty-desc">{description}</p>}
      {actionLabel && onAction && (
        <button
          type="button"
          className="admin-btn-primary admin-empty-action"
          onClick={onAction}
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
