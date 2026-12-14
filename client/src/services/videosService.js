import { videoRecords } from '../data/sampleData.js'
import { demoVideoRecords } from '../data/demoData.js'
import { orderedRecords } from '../utils/records.js'
import { fetchPublicJson, useRemoteApi } from './apiClient.js'
import { isDemoMode } from './dataMode.js'

export async function getVideos(records) {
  if (records) return orderedRecords(records)
  if (useRemoteApi) return orderedRecords(await fetchPublicJson('/videos'))
  return orderedRecords(isDemoMode ? demoVideoRecords : videoRecords)
}
