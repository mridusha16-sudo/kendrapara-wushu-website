import { navigation } from '../data/navigation.js'
import { siteConfig } from '../data/siteConfig.js'
import { siteContent } from '../data/siteContent.js'
import { orderedRecords } from '../utils/records.js'
import { enquiryTypes } from '../data/sampleData.js'

const orderedEnquiryTypes = orderedRecords(
  enquiryTypes.map((name, displayOrder) => ({
    id: name,
    name,
    visible: true,
    displayOrder,
  })),
).map((record) => record.name)

export const siteContentSnapshot = {
  content: siteContent,
  navigation,
  config: siteConfig,
  enquiryTypes: orderedEnquiryTypes,
}

export async function getSiteContent() {
  return siteContentSnapshot
}
