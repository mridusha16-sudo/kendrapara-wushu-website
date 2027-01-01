import assert from 'node:assert/strict'
import test from 'node:test'
import {
  eventOverlapsMonth,
  formatDate,
  formatDateRange,
  getEventDaysInMonth,
  isValidDateString,
} from '../client/src/utils/dateRanges.js'

test('date strings require valid YYYY-MM-DD values', () => {
  assert.equal(isValidDateString('2026-12-31'), true)
  assert.equal(isValidDateString('2026-02-29'), false)
  assert.equal(isValidDateString('12/31/2026'), false)
  assert.equal(isValidDateString(''), false)
})

test('date ranges format a same-day and multi-day event', () => {
  assert.equal(formatDate('2026-12-13', 'en-US'), 'Dec 13, 2026')
  assert.equal(formatDate('not-a-date', 'en-US'), '')
  assert.equal(
    formatDateRange('2026-12-13', '2026-12-13', 'en-US'),
    'Dec 13, 2026',
  )
  assert.equal(
    formatDateRange('2026-12-30', '2027-01-02', 'en-US'),
    'Dec 30, 2026 – Jan 2, 2027',
  )
})

test('events crossing months are included in each overlapping month', () => {
  const event = { startDate: '2026-12-30', endDate: '2027-01-02' }

  assert.equal(eventOverlapsMonth(event, 2026, 11), true)
  assert.equal(eventOverlapsMonth(event, 2027, 0), true)
  assert.equal(eventOverlapsMonth(event, 2027, 1), false)
  assert.deepEqual(getEventDaysInMonth(event, 2026, 11), [30, 31])
  assert.deepEqual(getEventDaysInMonth(event, 2027, 0), [1, 2])
})
