export default function AdminSkeleton({ count = 3, className = '' }) {
  return (
    <div className={`admin-skeleton-list ${className}`}>
      {[...Array(count)].map((_, i) => (
        <div key={i} className="admin-skeleton-line" />
      ))}
    </div>
  )
}
