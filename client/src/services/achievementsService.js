import { medalRecords } from '../data/sampleData.js'
import { demoMedalRecords } from '../data/demoData.js'
import { orderedRecords } from '../utils/records.js'
import { isDemoMode } from './dataMode.js'

export async function getAchievements(
  records = isDemoMode ? demoMedalRecords : medalRecords,
) {
  return orderedRecords(records)
}
