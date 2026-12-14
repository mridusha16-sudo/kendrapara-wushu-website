import { eventRecords } from '../data/sampleData.js'
import { demoEventRecords } from '../data/demoData.js'
import { orderedRecords } from '../utils/records.js'
import { isDemoMode } from './dataMode.js'

export async function getEvents(
  records = isDemoMode ? demoEventRecords : eventRecords,
) {
  return orderedRecords(records)
}
