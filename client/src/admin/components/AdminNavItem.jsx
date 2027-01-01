import { menuItemIcon } from '../menuConfig.js'

export default function AdminNavItem({
  item,
  isActive,
  onSelect,
  sidebarOpen,
}) {
  return (
    <button
      type="button"
      className={`admin-nav-item ${isActive ? 'admin-nav-item-active' : ''}`}
      onClick={() => onSelect(item.key)}
      aria-current={isActive ? 'page' : undefined}
    >
      {menuItemIcon(item.key) && (
        <span className="admin-nav-icon">{menuItemIcon(item.key)}</span>
      )}
      {sidebarOpen ? (
        <span className="admin-nav-label">{item.label}</span>
      ) : (
        <span className="admin-nav-label sr-only">{item.label}</span>
      )}
    </button>
  )
}
