export function visibleRecords(records) {
  return records.filter((record) => record.visible === true)
}

export function orderedRecords(records) {
  return visibleRecords(records).sort(
    (first, second) => first.displayOrder - second.displayOrder,
  )
}
