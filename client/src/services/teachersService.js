import { teacherRecords } from '../data/sampleData.js'
import { demoTeacherRecords } from '../data/demoData.js'
import { orderedRecords } from '../utils/records.js'
import { isDemoMode } from './dataMode.js'

export async function getTeachers(
  records = isDemoMode ? demoTeacherRecords : teacherRecords,
) {
  return orderedRecords(records)
}
