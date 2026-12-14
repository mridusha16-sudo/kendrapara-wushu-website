export function visibleRecords(records) {
  return records.filter((record) => record.visible === true)
}

export function orderedRecords(records) {
  return visibleRecords(records).sort(
    (first, second) => first.displayOrder - second.displayOrder,
  )
}

export function limitRecords(records, limit) {
  if (!Number.isSafeInteger(limit) || limit < 0) {
    throw new RangeError('Display limit must be a non-negative safe integer.')
  }

  return records.slice(0, limit)
}
