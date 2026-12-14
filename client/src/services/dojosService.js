import { dojoRecords } from '../data/sampleData.js'
import { demoDojoRecords } from '../data/demoData.js'
import { orderedRecords } from '../utils/records.js'
import { isDemoMode } from './dataMode.js'

export async function getDojos(
  records = isDemoMode ? demoDojoRecords : dojoRecords,
) {
  return orderedRecords(records)
}
