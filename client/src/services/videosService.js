import { videoRecords } from '../data/sampleData.js'
import { demoVideoRecords } from '../data/demoData.js'
import { orderedRecords } from '../utils/records.js'
import { isDemoMode } from './dataMode.js'

export async function getVideos(
  records = isDemoMode ? demoVideoRecords : videoRecords,
) {
  return orderedRecords(records)
}
