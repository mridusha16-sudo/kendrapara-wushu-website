import { eventRecords } from '../data/sampleData.js'
import { demoEventRecords } from '../data/demoData.js'
import { orderedRecords } from '../utils/records.js'
import { fetchPublicJson, useRemoteApi } from './apiClient.js'
import { isDemoMode } from './dataMode.js'

export async function getEvents(records) {
  if (records) return orderedRecords(records)
  if (useRemoteApi) return orderedRecords(await fetchPublicJson('/events'))
  return orderedRecords(isDemoMode ? demoEventRecords : eventRecords)
}
