import { gzip } from 'node:zlib'

const MINIMUM_SIZE = 1024

export function responseCompression(req, res, next) {
  const acceptsGzip = String(req.headers['accept-encoding'] || '')
    .split(',')
    .some((entry) => {
      const [name, ...parameters] = entry.trim().toLowerCase().split(';')
      const quality = parameters
        .map((parameter) => parameter.trim())
        .find((parameter) => parameter.startsWith('q='))
      return name === 'gzip' && (!quality || Number(quality.slice(2)) > 0)
    })
  if (!acceptsGzip || req.method === 'HEAD') return next()

  const end = res.end
  res.end = function (chunk, encoding, callback) {
    const done = typeof encoding === 'function' ? encoding : callback
    const body = Buffer.isBuffer(chunk)
      ? chunk
      : typeof chunk === 'string'
        ? Buffer.from(chunk, typeof encoding === 'string' ? encoding : 'utf8')
        : null
    const type = String(res.getHeader('content-type') || '')
    if (
      !body ||
      body.length < MINIMUM_SIZE ||
      !type.includes('application/json') ||
      res.statusCode < 200 ||
      res.statusCode === 204 ||
      res.getHeader('content-encoding')
    )
      return end.call(this, chunk, encoding, callback)

    res.setHeader('Content-Encoding', 'gzip')
    res.setHeader('Vary', appendVary(res.getHeader('Vary'), 'Accept-Encoding'))
    res.removeHeader('Content-Length')
    gzip(body, (error, compressed) => {
      if (error) {
        res.removeHeader('Content-Encoding')
        return end.call(res, chunk, encoding, callback)
      }
      end.call(res, compressed, done)
    })
    return res
  }
  next()
}

function appendVary(current, value) {
  const values = String(current || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  if (!values.some((item) => item.toLowerCase() === value.toLowerCase()))
    values.push(value)
  return values.join(', ')
}
