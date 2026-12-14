import { faqItems } from '../data/sampleData.js'
import { demoFaqItems } from '../data/demoData.js'
import { orderedRecords } from '../utils/records.js'
import { fetchPublicJson, useRemoteApi } from './apiClient.js'
import { isDemoMode } from './dataMode.js'

export async function getFaqs(records) {
  if (records) return orderedRecords(records)
  if (useRemoteApi) return orderedRecords(await fetchPublicJson('/faqs'))
  return orderedRecords(isDemoMode ? demoFaqItems : faqItems)
}
