export default function AdminNotifications({ notifications = [], onDismiss }) {
  if (notifications.length === 0) return null

  return (
    <div className="admin-notifications">
      {notifications.map((n) => (
        <div
          key={n.id}
          className={`admin-notification admin-notification-${n.type}`}
          role="alert"
          aria-live="polite"
        >
          <span>{n.message}</span>
          <button
            type="button"
            className="admin-notification-dismiss"
            onClick={() => onDismiss && onDismiss(n.id)}
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  )
}
