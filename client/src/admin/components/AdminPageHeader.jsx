export default function AdminPageHeader({ title, subtitle, actions }) {
  return (
    <div className="admin-page-heading">
      <div>
        <span className="admin-page-kicker">{title}</span>
        <h1 className="admin-page-title">{subtitle}</h1>
      </div>
      {actions && <div className="admin-page-actions">{actions}</div>}
    </div>
  )
}
