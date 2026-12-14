export function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()',
  )
  next()
}

export function notFoundHandler(req, res) {
  res.status(404).json({ error: 'Not found.' })
}

export function errorHandler(error, req, res, next) {
  if (error?.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request body exceeds 100 KB.' })
    return
  }
  console.error('Unhandled server error:', error?.message || error)
  res
    .status(500)
    .json({ error: 'Something went wrong. Please try again later.' })
}
