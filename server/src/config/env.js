const isBlank = (value) => !String(value ?? '').trim()

// An origin is scheme, host and optional port, with no path or credentials.
export function parseOrigin(value) {
  try {
    const url = new URL(value)
    const isOrigin =
      ['http:', 'https:'].includes(url.protocol) &&
      url.origin === String(value).replace(/\/$/, '')
    return isOrigin ? url.origin : null
  } catch {
    return null
  }
}

function checkProduction(environment, errors) {
  for (const name of ['MONGODB_URI', 'CLIENT_URL', 'MFA_ENCRYPTION_KEY']) {
    if (isBlank(environment[name])) {
      errors.push(`${name} is required in production.`)
    }
  }
  if (
    !isBlank(environment.CLIENT_URL) &&
    !String(environment.CLIENT_URL).startsWith('https://')
  ) {
    errors.push('CLIENT_URL must use HTTPS in production.')
  }
}

export function validateEnv(environment = process.env) {
  const errors = []
  if (environment.PORT) {
    const port = Number(environment.PORT)
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      errors.push('PORT must be a number from 1 to 65535.')
    }
  }
  if (environment.CLIENT_URL && !parseOrigin(environment.CLIENT_URL)) {
    errors.push('CLIENT_URL must be an origin such as https://example.org.')
  }
  if (environment.TRUST_PROXY && !/^\d$/.test(environment.TRUST_PROXY)) {
    errors.push('TRUST_PROXY must be the number of proxies, from 0 to 9.')
  }
  const key = String(environment.MFA_ENCRYPTION_KEY || '')
  const seeding =
    environment.PLATFORM_ADMIN_EMAIL && environment.PLATFORM_ADMIN_PASSWORD
  if ((key || seeding) && key.length < 32) {
    errors.push('MFA_ENCRYPTION_KEY must contain at least 32 characters.')
  }
  const cloudinaryFields = [
    environment.CLOUDINARY_CLOUD_NAME,
    environment.CLOUDINARY_API_KEY,
    environment.CLOUDINARY_API_SECRET,
  ]
  if (cloudinaryFields.some(Boolean) && !cloudinaryFields.every(Boolean)) {
    errors.push('Configure all Cloudinary variables to enable image uploads.')
  }
  const emailConfigured = [
    environment.SMTP_HOST,
    environment.SMTP_PORT,
    environment.SMTP_USER,
    environment.SMTP_PASSWORD,
    environment.EMAIL_FROM,
  ].some(Boolean)
  if (
    emailConfigured &&
    (!environment.SMTP_HOST ||
      !environment.SMTP_PORT ||
      !environment.EMAIL_FROM ||
      !environment.CLIENT_URL ||
      !parseOrigin(environment.CLIENT_URL))
  ) {
    errors.push(
      'Configure SMTP_HOST, SMTP_PORT, EMAIL_FROM, and a valid CLIENT_URL together.',
    )
  }
  if (Boolean(environment.SMTP_USER) !== Boolean(environment.SMTP_PASSWORD)) {
    errors.push('Configure SMTP_USER and SMTP_PASSWORD together.')
  }
  if (
    environment.SMTP_PORT &&
    (!/^\d+$/.test(String(environment.SMTP_PORT)) ||
      Number(environment.SMTP_PORT) < 1 ||
      Number(environment.SMTP_PORT) > 65535)
  ) {
    errors.push('SMTP_PORT must be a number from 1 to 65535.')
  }
  if (
    environment.SMTP_SECURE &&
    !['true', 'false'].includes(environment.SMTP_SECURE)
  ) {
    errors.push('SMTP_SECURE must be true or false.')
  }
  if (
    environment.EMAIL_FROM &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(environment.EMAIL_FROM)
  ) {
    errors.push('EMAIL_FROM must be a valid email address.')
  }
  if (environment.NODE_ENV === 'production') {
    checkProduction(environment, errors)
  }
  return { valid: errors.length === 0, errors }
}
