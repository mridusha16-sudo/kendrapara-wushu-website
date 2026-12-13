import assert from 'node:assert/strict'
import test from 'node:test'
import { orderedRecords, visibleRecords } from '../client/src/data/records.js'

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
