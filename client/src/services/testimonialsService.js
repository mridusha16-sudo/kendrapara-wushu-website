import { orderedRecords } from '../utils/records.js'
import { fetchPublicJson, useRemoteApi } from './apiClient.js'

export async function getTestimonials(records) {
  if (records) return orderedRecords(records)
  if (useRemoteApi)
    return orderedRecords(await fetchPublicJson('/testimonials'))
  return []
}
