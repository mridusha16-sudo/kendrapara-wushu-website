import './EmptyState.css'
export default function EmptyState({ title, description, role = 'status' }) {
  return (
    <div className="empty-state" role={role}>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  )
}
