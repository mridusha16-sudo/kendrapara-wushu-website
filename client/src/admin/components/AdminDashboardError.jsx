export default function AdminDashboardError({ error, onRetry }) {
  if (!error) return null

  return (
    <div className="admin-message admin-message-error" role="alert">
      <p>{error}</p>
      <button type="button" className="admin-btn-outline" onClick={onRetry}>
        Retry loading counts
      </button>
    </div>
  )
}
