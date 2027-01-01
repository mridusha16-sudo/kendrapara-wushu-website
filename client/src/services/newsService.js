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
import { fetchPublicJson, useRemoteApi } from './apiClient.js'
import { isDemoMode } from './dataMode.js'

export async function getNews(records) {
  if (records) return orderedRecords(records)
  if (useRemoteApi) return orderedRecords(await fetchPublicJson('/news'))
  return orderedRecords(isDemoMode ? demoNewsRecords : newsRecords)
}

export async function getLiveUpdates({
  source,
  news,
  announcements,
  manualUpdates,
} = {}) {
  const hasExplicitInput =
    source !== undefined ||
    news !== undefined ||
    announcements !== undefined ||
    manualUpdates !== undefined

  if (!hasExplicitInput && useRemoteApi) {
    return orderedRecords(await fetchPublicJson('/live-updates'))
  }

  return orderedRecords(
    getLiveUpdateItems(source ?? siteConfig.liveUpdatesSource, {
      newsRecords: orderedRecords(
        news ?? (isDemoMode ? demoNewsRecords : newsRecords),
      ),
      announcementRecords: orderedRecords(
        announcements ??
          (isDemoMode ? demoAnnouncementRecords : announcementRecords),
      ),
      manualUpdateRecords: orderedRecords(
        manualUpdates ??
          (isDemoMode ? demoManualUpdateRecords : manualUpdateRecords),
      ),
    }),
  )
}
