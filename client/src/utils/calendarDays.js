export function getCalendarDays(year, month) {
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cellCount = Math.ceil((firstDay + daysInMonth) / 7) * 7
  const calendarDays = Array.from(
    { length: cellCount },
    (_, index) => index - firstDay + 1,
  )

  return { calendarDays, daysInMonth }
}
