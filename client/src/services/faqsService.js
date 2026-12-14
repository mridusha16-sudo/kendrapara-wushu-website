import { faqItems } from '../data/sampleData.js'
import { demoFaqItems } from '../data/demoData.js'
import { orderedRecords } from '../utils/records.js'
import { isDemoMode } from './dataMode.js'

export async function getFaqs(records = isDemoMode ? demoFaqItems : faqItems) {
  return orderedRecords(records)
}
