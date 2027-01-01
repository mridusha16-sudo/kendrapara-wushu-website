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

export function errorHandler(error, req, res, _next) {
  if (error?.type === 'entity.too.large') {
    const upload = req.path.startsWith('/api/admin/media/')
    res.status(413).json({
      error: upload
        ? 'Image must be no larger than 5 MB.'
        : 'Request body exceeds 100 KB.',
    })
    return
  }
  if (error?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'The request body is not valid JSON.' })
    return
  }
  if (error?.name === 'CastError') {
    res.status(400).json({ error: 'Invalid record identifier or value.' })
    return
  }
  console.error('Unhandled server error:', error?.name || 'Error')
  res
    .status(500)
    .json({ error: 'Something went wrong. Please try again later.' })
}
