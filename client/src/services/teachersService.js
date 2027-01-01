import { teacherRecords } from '../data/sampleData.js'
import { demoTeacherRecords } from '../data/demoData.js'
import { orderedRecords } from '../utils/records.js'
import { fetchPublicJson, useRemoteApi } from './apiClient.js'
import { isDemoMode } from './dataMode.js'

export async function getTeachers(records) {
  if (records) return orderedRecords(records)
  if (useRemoteApi) return orderedRecords(await fetchPublicJson('/teachers'))
  return orderedRecords(isDemoMode ? demoTeacherRecords : teacherRecords)
}
