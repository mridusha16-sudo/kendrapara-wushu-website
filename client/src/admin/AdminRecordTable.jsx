export default function AdminRecordTable({
  items,
  onEdit,
  onHide,
  onDelete,
  onActionError,
  isRoles,
  isMessages,
  isAudit,
  canEdit,
  canHide,
  canDelete,
}) {
  const itemLabel = (item) =>
    item.name ||
    item.title ||
    item.headline ||
    item.heading ||
    item.athleteName ||
    item.authorName ||
    item.question ||
    item.contactName ||
    item.email ||
    item.action ||
    'Settings'
  const protectedRole = (item) =>
    isRoles &&
    String(item.name || '')
      .trim()
      .toLowerCase() === 'platform-admin'

  return (
    <div className="admin-table-wrap">
      <table>
        <thead>
          <tr>
            <th>Record</th>
            <th>Order / received</th>
            <th>Visibility</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id || item._id || item.email || item.name}>
              <td className="admin-cell-main">
                <strong>{itemLabel(item)}</strong>
                {isMessages && (
                  <p>
                    {item.contactEmail} · {item.contactTopic}
                    <br />
                    {item.contactMessage}
                  </p>
                )}
                {isAudit && (
                  <p>
                    {item.actor} · {new Date(item.createdAt).toLocaleString()}
                  </p>
                )}
                {isRoles && <p>{(item.permissions || []).join(', ')}</p>}
              </td>
              <td>
                {item.displayOrder ??
                  (item.receivedAt || item.createdAt
                    ? new Date(
                        item.receivedAt || item.createdAt,
                      ).toLocaleString()
                    : '—')}
              </td>
              <td>
                {typeof item.visible === 'boolean'
                  ? item.visible
                    ? 'Shown'
                    : 'Hidden'
                  : '—'}
              </td>
              <td className="admin-cell-actions">
                {canEdit && !protectedRole(item) && (
                  <button
                    type="button"
                    className="admin-btn-outline"
                    onClick={() => onEdit(item)}
                  >
                    Edit
                  </button>
                )}
                {canHide && (
                  <button
                    type="button"
                    className="admin-btn-outline"
                    onClick={() => onHide(item).catch(onActionError)}
                  >
                    {item.visible ? 'Hide' : 'Show'}
                  </button>
                )}
                {canDelete && !protectedRole(item) && (
                  <button
                    type="button"
                    className="admin-btn-danger"
                    onClick={() => onDelete(item).catch(onActionError)}
                  >
                    Delete
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
