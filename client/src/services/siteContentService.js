import { navigation } from '../data/navigation.js'
import { siteConfig } from '../data/siteConfig.js'
import { siteContent } from '../data/siteContent.js'
import { demoTeacherRecords } from '../data/demoData.js'
import { orderedRecords } from '../utils/records.js'
import { isDemoMode } from './dataMode.js'
import { enquiryTypes } from '../data/sampleData.js'

const orderedEnquiryTypes = orderedRecords(
  enquiryTypes.map((name, displayOrder) => ({
    id: name,
    name,
    visible: true,
    displayOrder,
  })),
).map((record) => record.name)

const content = {
  ...siteContent,
  sections: {
    ...siteContent.sections,
    teachers: {
      ...siteContent.sections.teachers,
      records: orderedRecords(
        isDemoMode ? demoTeacherRecords : siteContent.sections.teachers.records,
      ),
    },
  },
}

export const siteContentSnapshot = {
  content,
  navigation,
  config: siteConfig,
  enquiryTypes: orderedEnquiryTypes,
}

export async function getSiteContent() {
  return siteContentSnapshot
}
