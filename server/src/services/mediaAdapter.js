import crypto from 'node:crypto'

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

export async function uploadImage(buffer, mimeType, folder) {
  if (
    !Buffer.isBuffer(buffer) ||
    !buffer.length ||
    buffer.length > MAX_IMAGE_BYTES
  ) {
    throw Object.assign(new Error('Image must be no larger than 5 MB.'), {
      status: 400,
    })
  }
  if (
    !ALLOWED_IMAGE_TYPES.has(mimeType) ||
    !matchesImageSignature(buffer, mimeType)
  ) {
    throw Object.assign(new Error('Upload a valid JPG, PNG or WebP image.'), {
      status: 400,
    })
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
  const apiKey = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET
  if (!cloudName || !apiKey || !apiSecret) {
    throw Object.assign(new Error('Image uploads are not configured.'), {
      status: 503,
    })
  }
  const timestamp = Math.floor(Date.now() / 1000)
  const signature = crypto
    .createHash('sha1')
    .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
    .digest('hex')
  const form = new FormData()
  form.append('api_key', apiKey)
  form.append('folder', folder)
  form.append('timestamp', String(timestamp))
  form.append('signature', signature)
  form.append(
    'file',
    new Blob([buffer], { type: mimeType }),
    'association-image',
  )

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    { method: 'POST', body: form, signal: AbortSignal.timeout(20000) },
  )
  const result = await response.json().catch(() => null)
  if (
    !response.ok ||
    !/^https:\/\/res\.cloudinary\.com\//.test(result?.secure_url || '')
  ) {
    throw Object.assign(new Error('Cloudinary could not store this image.'), {
      status: 502,
    })
  }
  return result.secure_url
}

function matchesImageSignature(buffer, mimeType) {
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  }
  if (mimeType === 'image/png') {
    return buffer
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  }
  return (
    mimeType === 'image/webp' &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  )
}
