import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { requestJson, sendJson } from './adminApi.js'
import AdminRecordForm from './AdminRecordForm.jsx'
import AdminRecordTable from './AdminRecordTable.jsx'
import AdminListControls from './components/AdminListControls.jsx'
import AdminPagination from './components/AdminPagination.jsx'
import UserManagement from './components/UserManagement.jsx'
import {
  collections,
  fieldKind,
  SETTINGS_FIELDS,
  singleSections,
} from './sections.js'
import { useAdminFilters } from './useAdminFilters.js'
import { menuItemConfig } from './menuConfig.js'

export default function AdminWorkspace(props) {
  if (props.section === 'users') {
    return (
      <UserManagement
        actorEmail={props.actorEmail}
        permissions={props.permissions}
        addNotification={props.addNotification}
      />
    )
  }
  return <AdminContentWorkspace {...props} />
}

function AdminContentWorkspace({ section, permissions, addNotification }) {
  const [data, setData] = useState({ items: [], total: 0, page: 1 })
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState('displayOrder')
  const [sortDirection, setSortDirection] = useState('asc')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('info')
  const [busy, setBusy] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)
  const requestId = useRef(0)

  const recordSpec = collections.find((item) => item.key === section)
  const singleSpec = section.startsWith('single:')
    ? singleSections.find((item) => item.key === section.slice(7))
    : null
  const title = recordSpec?.label || singleSpec?.label || section
  const cfg = menuItemConfig[section]
  const endpoint = useMemo(() => {
    if (recordSpec) return `/api/admin/content/${recordSpec.key}`
    if (singleSpec) return `/api/admin/content/single/${singleSpec.key}`
    if (section === 'roles') return '/api/auth/roles'
    if (section === 'messages') return '/api/auth/messages'
    if (section === 'audit') return '/api/auth/audit'
    if (section === 'settings') return '/api/admin/content/settings'
    return ''
  }, [recordSpec, section, singleSpec])
  const { filterValue, setFilterValue, filterOptions } =
    useAdminFilters(recordSpec)
  const filterName = recordSpec?.filter
  const visibleItems = data.items || []
  const isSingleton = Boolean(singleSpec || section === 'settings')
  const isRoles = section === 'roles'
  const isMessages = section === 'messages'
  const isAudit = section === 'audit'
  const canCreate =
    Boolean(
      recordSpec && permissions.includes(`${recordSpec.permission}.create`),
    ) ||
    (isRoles && permissions.includes('roles.manage'))
  const canEdit =
    Boolean(
      recordSpec && permissions.includes(`${recordSpec.permission}.edit`),
    ) ||
    Boolean(
      singleSpec && permissions.includes(`${singleSpec.permission}.edit`),
    ) ||
    (isRoles && permissions.includes('roles.manage'))
  const canHide = Boolean(
    recordSpec && permissions.includes(`${recordSpec.permission}.hide`),
  )
  const canDelete =
    Boolean(
      recordSpec && permissions.includes(`${recordSpec.permission}.delete`),
    ) ||
    (isMessages && permissions.includes('messages.delete')) ||
    (isRoles && permissions.includes('roles.manage'))
  const readOnly = isMessages || isAudit

  const load = useCallback(async () => {
    if (!endpoint) return
    const currentRequest = ++requestId.current
    setBusy(true)
    setMessage('')
    setLoadFailed(false)
    try {
      const suffix = `?${filterName && filterValue ? `${filterName}=${encodeURIComponent(filterValue)}&` : ''}page=${page}${query ? `&q=${encodeURIComponent(query)}` : ''}${recordSpec ? `&sortBy=${encodeURIComponent(sortBy)}&sortDirection=${sortDirection}` : ''}`
      const result = await requestJson(`${endpoint}${suffix}`)
      if (currentRequest !== requestId.current) return
      setData(
        Array.isArray(result)
          ? { items: result, total: result.length, page: 1 }
          : result.items
            ? result
            : {
                items: result && Object.keys(result).length ? [result] : [],
                total: result && Object.keys(result).length ? 1 : 0,
                page: 1,
              },
      )
    } catch (error) {
      if (currentRequest !== requestId.current) return
      console.error('Unable to load admin records', error)
      setMessage('Unable to load records. Please try again.')
      setMessageType('error')
      setLoadFailed(true)
    } finally {
      if (currentRequest === requestId.current) setBusy(false)
    }
  }, [
    endpoint,
    filterName,
    filterValue,
    page,
    query,
    recordSpec,
    sortBy,
    sortDirection,
  ])

  useEffect(() => {
    setSelected(null)
    setPage(1)
  }, [section])

  useEffect(() => {
    load()
    return () => {
      requestId.current += 1
    }
  }, [load])

  function reportActionError(error) {
    console.error('Unable to update admin record', error)
    setMessage('Unable to update the record. Please try again.')
    setMessageType('error')
  }

  async function save(values) {
    const method =
      isSingleton || (isRoles && selected?.id)
        ? 'PUT'
        : selected?.id
          ? 'PATCH'
          : 'POST'
    const url =
      selected?.id && !isSingleton ? `${endpoint}/${selected.id}` : endpoint
    await sendJson(url, method, values)
    setSelected(null)
    setMessage('Saved successfully.')
    setMessageType('success')
    addNotification({ type: 'success', message: 'Record saved successfully.' })
    await load()
  }

  async function setVisibility(item) {
    await sendJson(`${endpoint}/${item.id}/visibility`, 'PATCH', {
      visible: !item.visible,
    })
    setMessage(`Record ${!item.visible ? 'shown' : 'hidden'} successfully.`)
    setMessageType('success')
    addNotification({
      type: 'success',
      message: `Record ${!item.visible ? 'shown' : 'hidden'} successfully.`,
    })
    await load()
  }

  async function remove(item) {
    const name =
      item.name || item.title || item.headline || item.question || item.id
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return
    await requestJson(`${endpoint}/${item.id}`, { method: 'DELETE' })
    setMessage('Record deleted successfully.')
    setMessageType('success')
    addNotification({
      type: 'success',
      message: 'Record deleted successfully.',
    })
    await load()
  }

  const fields =
    recordSpec?.fields ||
    singleSpec?.fields ||
    (section === 'settings'
      ? SETTINGS_FIELDS
      : section === 'roles'
        ? ['name', 'description', 'permissions']
        : [])

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <span>{cfg?.label || 'Administration'}</span>
          <h1>{title}</h1>
        </div>
        <div className="admin-page-actions">
          {canCreate && !isSingleton && section !== 'settings' && (
            <button
              type="button"
              className="admin-btn-primary"
              onClick={() => setSelected({})}
            >
              Add {cfg?.label || 'Record'}
            </button>
          )}
          {isSingleton && canEdit && (
            <button
              type="button"
              className="admin-btn-primary"
              onClick={() => setSelected(visibleItems[0] || {})}
            >
              Edit section
            </button>
          )}
          {section === 'settings' &&
            permissions.includes('platform.settings') && (
              <button
                type="button"
                className="admin-btn-primary"
                onClick={() => setSelected(visibleItems[0] || {})}
              >
                Edit settings
              </button>
            )}
        </div>
      </div>
      {(isMessages || isAudit || isRoles || recordSpec) && (
        <AdminListControls
          recordSpec={recordSpec}
          query={query}
          setQuery={setQuery}
          load={load}
          filterValue={filterValue}
          setFilterValue={setFilterValue}
          filterOptions={filterOptions}
          sortBy={sortBy}
          setSortBy={setSortBy}
          sortDirection={sortDirection}
          setSortDirection={setSortDirection}
          setPage={setPage}
        />
      )}
      {message && (
        <p
          className={`admin-message admin-message-${messageType}`}
          role="alert"
          aria-live="polite"
        >
          {message}
        </p>
      )}
      {loadFailed && (
        <button type="button" className="admin-btn-outline" onClick={load}>
          Retry loading records
        </button>
      )}
      {busy ? (
        <div className="admin-loading-state">
          <p>Loading records…</p>
        </div>
      ) : loadFailed ? null : visibleItems.length ? (
        <AdminRecordTable
          items={visibleItems}
          section={section}
          permissions={permissions}
          onEdit={(item) => setSelected(item)}
          onHide={setVisibility}
          onDelete={remove}
          onActionError={reportActionError}
          isSingleton={isSingleton}
          isRoles={isRoles}
          isMessages={isMessages}
          isAudit={isAudit}
          canEdit={canEdit}
          canHide={canHide}
          canDelete={canDelete}
          readOnly={readOnly}
        />
      ) : (
        <div className="admin-empty-state">
          <p className="admin-empty">No records are available.</p>
          {canCreate && !isSingleton && section !== 'settings' && (
            <button
              type="button"
              className="admin-btn-primary"
              onClick={() => setSelected({})}
            >
              Add first record
            </button>
          )}
        </div>
      )}
      {!loadFailed && (
        <AdminPagination
          page={page}
          total={data.total}
          onPageChange={setPage}
        />
      )}
      {selected && (
        <AdminRecordForm
          title={selected.id ? 'Edit record' : 'Create record'}
          fields={fields}
          initial={selected}
          kind={fieldKind}
          uploadScope={
            recordSpec?.key ||
            singleSpec?.key ||
            (section === 'settings' ? 'settings' : '')
          }
          filterOptions={
            recordSpec?.filter
              ? { [recordSpec.filter]: filterOptions }
              : undefined
          }
          onClose={() => setSelected(null)}
          required={recordSpec?.required}
          onSave={save}
        />
      )}
      {readOnly && (
        <p className="admin-note">
          Visitor messages and audit records are read-only here.
        </p>
      )}
    </section>
  )
}
