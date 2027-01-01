export function isValidDateString(value) {
  if (typeof value !== 'string') return false
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export function parseDateString(value) {
  if (!isValidDateString(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function formatDate(value, locale) {
  if (!isValidDateString(value)) return ''

  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parseDateString(value))
}

export function formatDateRange(startDate, endDate, locale) {
  if (!isValidDateString(startDate)) return ''
  if (endDate && isValidDateString(endDate) && endDate !== startDate) {
    const start = parseDateString(startDate)
    const end = parseDateString(endDate)
    const formatter = new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
    return `${formatter.format(start)} – ${formatter.format(end)}`
  }

  return formatDate(startDate, locale)
}

export function eventOverlapsMonth(event, year, month) {
  if (!isValidDateString(event?.startDate)) return false
  const endDate =
    isValidDateString(event.endDate) && event.endDate >= event.startDate
      ? event.endDate
      : event.startDate
  const monthStart = new Date(year, month, 1)
  const monthEnd = new Date(year, month + 1, 0)
  const start = parseDateString(event.startDate)
  const end = parseDateString(endDate)

  return start <= monthEnd && end >= monthStart
}

export function getEventDaysInMonth(event, year, month) {
  if (!eventOverlapsMonth(event, year, month)) return []
  if (!isValidDateString(event.startDate)) return []

  const endDate =
    isValidDateString(event.endDate) && event.endDate >= event.startDate
      ? event.endDate
      : event.startDate
  const monthStart = new Date(year, month, 1)
  const monthEnd = new Date(year, month + 1, 0)
  const start = parseDateString(event.startDate)
  const end = parseDateString(endDate)
  const firstDay = start < monthStart ? 1 : start.getDate()
  const lastDay = end > monthEnd ? monthEnd.getDate() : end.getDate()

  return Array.from(
    { length: lastDay - firstDay + 1 },
    (_, index) => firstDay + index,
  )
}
