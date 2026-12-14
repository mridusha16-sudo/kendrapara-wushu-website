import { medalRecords } from '../data/sampleData.js'
import { demoMedalRecords } from '../data/demoData.js'
import { orderedRecords } from '../utils/records.js'
import { fetchPublicJson, useRemoteApi } from './apiClient.js'
import { isDemoMode } from './dataMode.js'

export async function getAchievements(records) {
  if (records) return orderedRecords(records)
  if (useRemoteApi)
    return orderedRecords(await fetchPublicJson('/achievements'))
  return orderedRecords(isDemoMode ? demoMedalRecords : medalRecords)
}
