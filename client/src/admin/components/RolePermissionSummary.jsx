const MODULES = [
  ['Dashboard', ['navbar']],
  ['Hero & Homepage Content', ['hero']],
  ['About, Disciplines & Training', ['about', 'disciplines', 'training']],
  ['News & Announcements', ['news', 'announcements']],
  ['Events & Updates', ['events', 'updates']],
  ['Dojos & Teachers', ['dojos', 'teachers']],
  ['Medals & Achievements', ['medals']],
  ['Sponsors & Partnerships', ['sponsors']],
  ['Gallery & Videos', ['albums', 'subalbums', 'photos', 'videos']],
  ['Testimonials & FAQs', ['testimonials', 'faqs']],
  ['Messages & Enquiries', ['messages', 'enquirytypes']],
  ['Contact, Footer & Legal', ['contact', 'footer', 'privacy', 'terms']],
  ['Accounts & Platform', ['users', 'roles', 'account', 'audit', 'platform']],
]

// Read-only: permissions come from the assigned roles.
export default function RolePermissionSummary({ permissions }) {
  return (
    <div className="admin-permissions-panel">
      <h3>Effective permissions ({permissions.length})</h3>
      <p className="admin-note">
        The combined permissions of the selected roles. To change them, change
        the roles.
      </p>
      {MODULES.map(([label, prefixes]) => {
        const held = permissions
          .filter((item) => prefixes.includes(item.split('.')[0]))
          .sort()
        return held.length ? (
          <div className="admin-permission-module" key={label}>
            <h4>{label}</h4>
            <p className="admin-permission-key">{held.join(', ')}</p>
          </div>
        ) : null
      })}
    </div>
  )
}
