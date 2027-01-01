import { navigation } from '../data/navigation.js'
import { siteConfig } from '../data/siteConfig.js'
import { siteContent } from '../data/siteContent.js'
import { orderedRecords } from '../utils/records.js'
import { enquiryTypes } from '../data/sampleData.js'
import { fetchPublicJson, useRemoteApi } from './apiClient.js'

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

function mergeRemoteSite(remote) {
  const s = remote?.sections || {}
  const cfg = remote?.settings || {}

  return {
    content: {
      ...siteContent,
      hero: s.hero ? { ...siteContent.hero, ...s.hero } : siteContent.hero,
      navbar: {
        ...siteContent.navbar,
        brandMark:
          cfg.brandMark || s.navbar?.brandMark || siteContent.navbar.brandMark,
        brand: cfg.brand || s.navbar?.brand || siteContent.navbar.brand,
        district:
          cfg.district || s.navbar?.district || siteContent.navbar.district,
        more: s.navbar?.more || siteContent.navbar.more,
      },
      footer: s.footer
        ? {
            ...siteContent.footer,
            brand: s.footer.brand || siteContent.footer.brand,
            description: s.footer.description || siteContent.footer.description,
            copyright: s.footer.copyright || siteContent.footer.copyright,
            socialLinks: s.footer.socialLinks || [],
          }
        : siteContent.footer,
      sections: {
        ...siteContent.sections,
        about: s.about
          ? {
              ...siteContent.sections.about,
              ...s.about,
              missionCards: [
                {
                  number: '01',
                  title:
                    s.about.missionTitle ||
                    siteContent.sections.about.missionCards[0].title,
                  description:
                    s.about.missionDescription ||
                    siteContent.sections.about.missionCards[0].description,
                },
                {
                  number: '02',
                  title:
                    s.about.visionTitle ||
                    siteContent.sections.about.missionCards[1].title,
                  description:
                    s.about.visionDescription ||
                    siteContent.sections.about.missionCards[1].description,
                },
              ],
            }
          : siteContent.sections.about,
        disciplines: s.disciplines
          ? { ...siteContent.sections.disciplines, ...s.disciplines }
          : siteContent.sections.disciplines,
        training: s.training
          ? { ...siteContent.sections.training, ...s.training }
          : siteContent.sections.training,
        contact: s.contact
          ? {
              ...siteContent.sections.contact,
              ...s.contact,
              description:
                s.contact.description ||
                siteContent.sections.contact.description,
            }
          : siteContent.sections.contact,
        location: s.contact
          ? {
              ...siteContent.sections.location,
              directionsUrl:
                s.contact.directionsUrl ||
                siteContent.sections.location.directionsUrl,
              directionsLabel:
                s.contact.directionsLabel ||
                siteContent.sections.location.directionsLabel,
              directionsNote:
                s.contact.directionsNote ||
                siteContent.sections.location.directionsNote,
              mapEmbedUrl: s.contact.mapEmbedUrl || '',
              mapKicker:
                s.contact.mapKicker || siteContent.sections.location.mapKicker,
              mapTitle:
                s.contact.mapTitle || siteContent.sections.location.mapTitle,
              mapDescription:
                s.contact.mapDescription ||
                siteContent.sections.location.mapDescription,
              addressTitle:
                s.contact.addressTitle ||
                siteContent.sections.location.addressTitle,
              addressPlaceholder:
                s.contact.venueAddress ||
                s.contact.addressPlaceholder ||
                siteContent.sections.location.addressPlaceholder,
            }
          : siteContent.sections.location,
        legal: {
          ...siteContent.sections.legal,
          privacy: s.privacy
            ? { ...siteContent.sections.legal.privacy, ...s.privacy }
            : siteContent.sections.legal.privacy,
          terms: s.terms
            ? { ...siteContent.sections.legal.terms, ...s.terms }
            : siteContent.sections.legal.terms,
        },
      },
    },
    navigation: {
      primary: s.navbar?.primary || navigation.primary,
      more: s.navbar?.moreLinks || navigation.more,
      footer: s.footer?.groups || navigation.footer,
    },
    config: {
      ...siteConfig,
      ...cfg,
    },
    enquiryTypes:
      Array.isArray(remote?.enquiryTypes) && remote.enquiryTypes.length > 0
        ? remote.enquiryTypes
        : orderedEnquiryTypes,
  }
}

export async function getSiteContent() {
  if (useRemoteApi) {
    const remote = await fetchPublicJson('/site')
    return mergeRemoteSite(remote)
  }
  return siteContentSnapshot
}
