import { menuItemConfig } from '../menuConfig.js'
import AdminNavItem from './AdminNavItem.jsx'

export default function AdminNavGroup({
  group,
  sidebarOpen,
  permissions,
  section,
  onSelect,
}) {
  const visibleItems = group.items
    .map((key) => {
      const cfg = menuItemConfig[key]
      if (!cfg) return null
      if (cfg.permission && !permissions.has(cfg.permission)) return null
      return { key, ...cfg }
    })
    .filter(Boolean)

  if (visibleItems.length === 0) return null

  return (
    <section className="admin-nav-group">
      {sidebarOpen && <h2 className="admin-nav-group-label">{group.label}</h2>}
      <ul className="admin-nav-list">
        {visibleItems.map((item) => {
          const isActive = section === item.key
          return (
            <li key={item.key}>
              <AdminNavItem
                item={item}
                isActive={isActive}
                onSelect={onSelect}
                sidebarOpen={sidebarOpen}
              />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
