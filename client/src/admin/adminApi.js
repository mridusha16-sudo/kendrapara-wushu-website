export async function requestJson(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const error = new Error(
      payload?.error || `Request failed with status ${response.status}.`,
    )
    error.code = payload?.code
    error.payload = payload
    error.status = response.status
    throw error
  }
  return payload
}

export function sendJson(path, method, body) {
  return requestJson(path, { method, body: JSON.stringify(body) })
}

export async function uploadImage(file, scope) {
  const allowed = ['image/jpeg', 'image/png', 'image/webp']
  if (!allowed.includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error('Choose a JPG, PNG or WebP image no larger than 5 MB.')
  }
  const response = await fetch(`/api/admin/media/${scope}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': file.type },
    body: file,
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error || 'Image upload failed.')
  return payload.imageUrl
}
