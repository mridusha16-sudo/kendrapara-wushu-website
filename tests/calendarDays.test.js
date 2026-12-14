import assert from 'node:assert/strict'
import test from 'node:test'
import { getCalendarDays } from '../client/src/utils/calendarDays.js'

test('calendar days include complete weeks and retain day numbers', () => {
  const { calendarDays, daysInMonth } = getCalendarDays(2026, 7)

  assert.equal(daysInMonth, 31)
  assert.equal(calendarDays.length, 42)
  assert.equal(calendarDays[0], -5)
  assert.equal(calendarDays.at(-1), 36)
  assert.deepEqual(
    calendarDays.filter((day) => day >= 1 && day <= daysInMonth),
    Array.from({ length: 31 }, (_, index) => index + 1),
  )
})

test('calendar days use five weeks when the month fits', () => {
  const { calendarDays, daysInMonth } = getCalendarDays(2026, 5)

  assert.equal(daysInMonth, 30)
  assert.equal(calendarDays.length, 35)
  assert.equal(calendarDays[0], 0)
  assert.equal(calendarDays.at(-1), 34)
})
