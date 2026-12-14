import { sponsorsAndPartnerships } from '../data/sampleData.js'
import { demoSponsorsAndPartnerships } from '../data/demoData.js'
import { orderedRecords } from '../utils/records.js'
import { fetchPublicJson, useRemoteApi } from './apiClient.js'
import { isDemoMode } from './dataMode.js'

export async function getSponsorsAndPartnerships(records) {
  if (records) return orderedRecords(records)
  if (useRemoteApi) return orderedRecords(await fetchPublicJson('/sponsors'))
  return orderedRecords(
    isDemoMode ? demoSponsorsAndPartnerships : sponsorsAndPartnerships,
  )
}
