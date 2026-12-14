import {
  announcementRecords,
  manualUpdateRecords,
  newsRecords,
} from '../data/sampleData.js'
import {
  demoAnnouncementRecords,
  demoManualUpdateRecords,
  demoNewsRecords,
} from '../data/demoData.js'
import { siteConfig } from '../data/siteConfig.js'
import { getLiveUpdateItems } from '../utils/liveUpdates.js'
import { orderedRecords } from '../utils/records.js'
import { isDemoMode } from './dataMode.js'

export async function getNews(
  records = isDemoMode ? demoNewsRecords : newsRecords,
) {
  return orderedRecords(records)
}

export async function getLiveUpdates({
  source = siteConfig.liveUpdatesSource,
  news = isDemoMode ? demoNewsRecords : newsRecords,
  announcements = isDemoMode ? demoAnnouncementRecords : announcementRecords,
  manualUpdates = isDemoMode ? demoManualUpdateRecords : manualUpdateRecords,
} = {}) {
  return orderedRecords(
    getLiveUpdateItems(source, {
      newsRecords: orderedRecords(news),
      announcementRecords: orderedRecords(announcements),
      manualUpdateRecords: orderedRecords(manualUpdates),
    }),
  )
}
