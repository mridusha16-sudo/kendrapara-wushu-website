const SAFE_PROTOCOLS = new Set(['http:', 'https:'])
const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/

export function isSafeUrl(value) {
  if (typeof value !== 'string' || value.trim() === '') return false

  try {
    const url = new URL(value.trim())

    return (
      SAFE_PROTOCOLS.has(url.protocol) &&
      url.hostname !== '' &&
      url.username === '' &&
      url.password === ''
    )
  } catch {
    return false
  }
}

export function getYouTubeVideoId(value) {
  if (!isSafeUrl(value)) return null

  const url = new URL(value.trim())
  const hostname = url.hostname.toLowerCase().replace(/^www\./, '')
  let videoId = null

  if (hostname === 'youtu.be') {
    videoId = url.pathname.split('/').filter(Boolean)[0]
  } else if (
    hostname === 'youtube.com' ||
    hostname === 'm.youtube.com' ||
    hostname === 'youtube-nocookie.com'
  ) {
    const segments = url.pathname.split('/').filter(Boolean)

    if (url.pathname === '/watch') {
      videoId = url.searchParams.get('v')
    } else if (['embed', 'shorts', 'live'].includes(segments[0])) {
      videoId = segments[1]
    }
  }

  return videoId && YOUTUBE_ID_PATTERN.test(videoId) ? videoId : null
}

export function isYouTubeUrl(value) {
  return getYouTubeVideoId(value) !== null
}

export function getYouTubeEmbedUrl(value) {
  const videoId = getYouTubeVideoId(value)
  return videoId ? `https://www.youtube-nocookie.com/embed/${videoId}` : null
}
