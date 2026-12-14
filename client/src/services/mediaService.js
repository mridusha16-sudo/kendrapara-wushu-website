const mediaMap = new Map([
  ['/Hero_banner_page.jpg', '/hero-banner-page.webp'],
  ['/Dojo_training.jpg', '/dojo-training.webp'],
  ['/wushu_competition.jpg', '/wushu-competition.webp'],
  ['/medal_ceremony.jpg', '/medal-ceremony.webp'],
  ['/Sanda.jpg', '/sanda.webp'],
  ['/taolu.jpg', '/taolu.webp'],
])

export function getImageUrl(value) {
  if (typeof value !== 'string' || value.trim() === '') return ''
  const [path] = value.trim().split('?')
  return mediaMap.get(path) || path
}
