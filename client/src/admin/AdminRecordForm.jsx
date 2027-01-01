import { useState } from 'react'
import { uploadImage } from './adminApi.js'
import AdminField, { IMAGE_FIELDS } from './components/AdminField.jsx'

export default function AdminRecordForm({
  title,
  fields,
  initial,
  kind,
  uploadScope,
  filterOptions,
  required,
  onClose,
  onSave,
}) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(
      fields.map((field) => [
        field,
        initial[field] ?? defaultValue(field, kind(field)),
      ]),
    ),
  )
  const [files, setFiles] = useState({})
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState('')

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
  }

  async function submit(event) {
    event.preventDefault()
    try {
      const payload = { ...values }
      for (const [field, file] of Object.entries(files)) {
        setUploading(field)
        payload[field] = await uploadImage(file, uploadScope)
      }
      setUploading('')
      for (const field of fields) {
        if (kind(field) === 'number') payload[field] = Number(payload[field])
        if (kind(field) === 'checkbox') payload[field] = Boolean(payload[field])
        if (
          [
            'items',
            'buttons',
            'slides',
            'pillars',
            'groups',
            'socialLinks',
            'permissions',
            'roles',
            'theme',
            'fonts',
            'layout',
          ].includes(field) &&
          typeof payload[field] === 'string'
        )
          payload[field] = JSON.parse(
            payload[field] ||
              ([
                'items',
                'buttons',
                'slides',
                'pillars',
                'groups',
                'socialLinks',
                'permissions',
                'roles',
              ].includes(field)
                ? '[]'
                : '{}'),
          )
      }
      await onSave(payload)
    } catch (failure) {
      setUploading('')
      setError(failure.message || 'Check the form values.')
    }
  }

  const imageFields = fields.filter((field) => IMAGE_FIELDS.includes(field))

  return (
    <div className="admin-modal-backdrop" onClick={onClose}>
      <section
        className="admin-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-form-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="admin-modal-header">
          <h2 id="admin-form-title">{title}</h2>
          <button
            type="button"
            className="admin-modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <form className="admin-form" onSubmit={submit}>
          {imageFields.length > 0 && (
            <p className="admin-note">
              Images must be stored in Cloudinary. Choose a file to upload, or
              paste an existing Cloudinary image address.
            </p>
          )}
          {fields.map((field) => (
            <AdminField
              key={field}
              section={uploadScope}
              name={field}
              value={values[field]}
              kind={kind(field)}
              fileName={files[field]?.name}
              onChange={update}
              onUpload={(file) => {
                setError('')
                setFiles((current) => ({ ...current, [field]: file }))
              }}
              options={filterOptions?.[field]}
              required={Boolean(required?.includes(field))}
            />
          ))}
          {uploading && <p role="status">Uploading {uploading}…</p>}
          {error && (
            <p role="alert" className="admin-error">
              {error}
            </p>
          )}
          <div className="admin-form-actions">
            <button
              type="button"
              className="admin-btn-outline"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="admin-btn-primary"
              disabled={Boolean(uploading)}
            >
              Save
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function defaultValue(name, kind) {
  if (kind === 'checkbox')
    return [
      'partnersSectionVisible',
      'dojosVisible',
      'liveUpdatesVisible',
      'videosVisible',
    ].includes(name)
  if (kind === 'number')
    return name.endsWith('DisplayLimit') ? Number.MAX_SAFE_INTEGER : 0
  if (['items', 'permissions', 'roles'].includes(name)) return '[]'
  if (['theme', 'fonts', 'layout'].includes(name)) return '{}'
  if (name === 'liveUpdatesSource') return 'auto'
  if (name === 'disciplines') return []
  return ''
}
