import assert from 'node:assert/strict'
import test from 'node:test'
import {
  limitRecords,
  orderedRecords,
  visibleRecords,
} from '../client/src/utils/records.js'

test('visibleRecords includes only explicitly visible entries', () => {
  const records = [
    { id: 'visible', visible: true },
    { id: 'hidden', visible: false },
    { id: 'unspecified' },
  ]

  assert.deepEqual(
    visibleRecords(records).map((record) => record.id),
    ['visible'],
  )
})

test('orderedRecords sorts visible entries without mutating its input', () => {
  const records = [
    { id: 'later', visible: true, displayOrder: 2 },
    { id: 'hidden', visible: false, displayOrder: 0 },
    { id: 'first', visible: true, displayOrder: 1 },
  ]

  assert.deepEqual(
    orderedRecords(records).map((record) => record.id),
    ['first', 'later'],
  )
  assert.deepEqual(
    records.map((record) => record.id),
    ['later', 'hidden', 'first'],
  )
})

test('orderedRecords handles an empty collection', () => {
  assert.deepEqual(orderedRecords([]), [])
})

test('limitRecords applies finite and effectively unlimited display limits', () => {
  const records = ['first', 'second', 'third']

  assert.deepEqual(limitRecords(records, 0), [])
  assert.deepEqual(limitRecords(records, 2), ['first', 'second'])
  assert.deepEqual(limitRecords(records, Number.MAX_SAFE_INTEGER), records)
})

test('limitRecords rejects invalid display limits', () => {
  assert.throws(() => limitRecords(['record'], -1), RangeError)
  assert.throws(() => limitRecords(['record'], 1.5), RangeError)
})
