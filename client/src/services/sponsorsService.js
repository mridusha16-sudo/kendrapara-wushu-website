import { sponsorsAndPartnerships } from '../data/sampleData.js'
import { demoSponsorsAndPartnerships } from '../data/demoData.js'
import { orderedRecords } from '../utils/records.js'
import { isDemoMode } from './dataMode.js'

export async function getSponsorsAndPartnerships(
  records = isDemoMode ? demoSponsorsAndPartnerships : sponsorsAndPartnerships,
) {
  return orderedRecords(records)
}
