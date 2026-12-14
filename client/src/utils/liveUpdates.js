import { visibleRecords } from './records.js'

export function getLiveUpdateItems(
  source,
  { newsRecords, announcementRecords, manualUpdateRecords },
) {
  const automaticItems = [
    ...visibleRecords(newsRecords).map((record) => ({
      id: `news-${record.id}`,
      visible: record.visible,
      heading: record.headline,
      shortDescription: record.shortDescription,
      sourceType: 'News',
      link: '#news',
      displayOrder: record.displayOrder,
    })),
    ...visibleRecords(announcementRecords).map((record) => ({
      ...record,
      sourceType: 'Announcement',
    })),
  ]
  const manualItems = visibleRecords(manualUpdateRecords).map((record) => ({
    ...record,
    sourceType: 'Manual update',
  }))

  if (source === 'auto') {
    return automaticItems.sort(
      (first, second) => first.displayOrder - second.displayOrder,
    )
  }

  if (source === 'manual') {
    return manualItems.sort(
      (first, second) => first.displayOrder - second.displayOrder,
    )
  }

  if (source === 'both') {
    return [...automaticItems, ...manualItems].sort(
      (first, second) => first.displayOrder - second.displayOrder,
    )
  }

  return []
}
