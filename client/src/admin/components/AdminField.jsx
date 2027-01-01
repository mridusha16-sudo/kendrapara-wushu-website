import { fieldChoices } from '../sections.js'

const URL_FIELDS = [
  'logo',
  'image',
  'imageUrl',
  'coverImage',
  'portraitImage',
  'photo',
  'thumbnail',
  'videoUrl',
  'websiteUrl',
  'link',
  'mapEmbedUrl',
  'directionsUrl',
  'registrationOrDetailsUrl',
]

export const IMAGE_FIELDS = [
  'logo',
  'image',
  'imageUrl',
  'coverImage',
  'portraitImage',
  'photo',
  'thumbnail',
]

const JSON_FIELDS = [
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
]

function formatValue(value) {
  if (Array.isArray(value) || (value && typeof value === 'object'))
    return JSON.stringify(value, null, 2)
  return value ?? ''
}

export default function AdminField({
  section,
  name,
  value,
  kind,
  fileName,
  onChange,
  onUpload,
  options,
  required,
}) {
  const label = name.replace(/[A-Z]/g, (char) => ` ${char.toLowerCase()}`)
  const choices = fieldChoices(section, name)
  const caption = (
    <span className="admin-field-label">
      {label}
      {required && <span className="admin-field-required">*</span>}
    </span>
  )

  if (choices && name === 'disciplines') {
    const selected = Array.isArray(value) ? value : []
    return (
      <fieldset className="admin-field-row">
        <legend>{caption}</legend>
        {choices.map((choice) => (
          <label className="admin-checkbox" key={choice}>
            <input
              type="checkbox"
              checked={selected.includes(choice)}
              onChange={(event) =>
                onChange(
                  name,
                  event.target.checked
                    ? [...selected, choice]
                    : selected.filter((item) => item !== choice),
                )
              }
            />
            <span>{choice}</span>
          </label>
        ))}
      </fieldset>
    )
  }

  if (URL_FIELDS.includes(name)) {
    return (
      <label className="admin-field-row">
        {caption}
        <div className="admin-field-input-wrapper">
          <input
            type="url"
            className="admin-field-input"
            value={value || ''}
            onChange={(event) => onChange(name, event.target.value)}
          />
          {IMAGE_FIELDS.includes(name) && (
            <>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="admin-field-file"
                onChange={(event) =>
                  event.target.files?.[0] && onUpload(event.target.files[0])
                }
              />
              <small className="admin-field-hint">
                JPG, PNG or WebP · Maximum 5 MB
                {fileName ? ` · Ready to upload: ${fileName}` : ''}
              </small>
            </>
          )}
        </div>
      </label>
    )
  }

  // Records chosen by ID (albums) and fixed lists from the requirements.
  const list =
    options?.length > 0
      ? options
      : (
          choices ||
          (kind.startsWith('select:') ? kind.slice(7).split(',') : null)
        )?.map((item) => ({ value: item, label: item }))
  if (list) {
    return (
      <label className="admin-field-row">
        {caption}
        <select
          className="admin-field-select"
          value={value || ''}
          onChange={(event) => onChange(name, event.target.value)}
        >
          <option value="">Select…</option>
          {list.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    )
  }

  if (kind === 'checkbox') {
    return (
      <label className="admin-checkbox">
        <input
          type="checkbox"
          className="admin-checkbox-input"
          checked={Boolean(value)}
          onChange={(event) => onChange(name, event.target.checked)}
        />
        {caption}
      </label>
    )
  }

  const textarea = kind === 'textarea' || JSON_FIELDS.includes(name)
  return (
    <label className="admin-field-row">
      {caption}
      {textarea ? (
        <textarea
          className="admin-field-textarea"
          rows={name === 'permissions' ? 5 : 3}
          value={formatValue(value)}
          onChange={(event) => onChange(name, event.target.value)}
        />
      ) : (
        <input
          className="admin-field-input"
          type={kind}
          value={formatValue(value)}
          onChange={(event) => onChange(name, event.target.value)}
        />
      )}
    </label>
  )
}
