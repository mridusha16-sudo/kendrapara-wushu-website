import { dojoRecords } from '../data/sampleData.js'
import { demoDojoRecords } from '../data/demoData.js'
import { orderedRecords } from '../utils/records.js'
import { fetchPublicJson, useRemoteApi } from './apiClient.js'
import { isDemoMode } from './dataMode.js'

export async function getDojos(records) {
  if (records) return orderedRecords(records)
  if (useRemoteApi) return orderedRecords(await fetchPublicJson('/dojos'))
  return orderedRecords(isDemoMode ? demoDojoRecords : dojoRecords)
}
