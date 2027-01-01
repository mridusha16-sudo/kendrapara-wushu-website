import mongoose from 'mongoose'

const visibleTrue = { type: Boolean, default: true }
const text = { type: String, default: '' }
const mixedList = { type: [mongoose.Schema.Types.Mixed], default: [] }

function model(name, schema) {
  return mongoose.models[name] || mongoose.model(name, schema)
}

const heroSchema = new mongoose.Schema({
  eyebrow: text,
  title: text,
  description: text,
  subtitle: text,
  imageUrl: text,
  imageAlt: text,
  missionButton: text,
  trainingButton: text,
  missionLink: text,
  trainingLink: text,
  buttons: { ...mixedList },
  slides: { ...mixedList },
  visible: visibleTrue,
})
export const HeroModel = model('Hero', heroSchema)

const aboutSchema = new mongoose.Schema({
  eyebrow: text,
  title: text,
  body: text,
  storyHeading: text,
  storyImage: text,
  storyImageAlt: text,
  storyBadge: text,
  storyCaption: text,
  learnMoreLabel: text,
  learnMoreLink: text,
  missionTitle: text,
  missionDescription: text,
  visionTitle: text,
  visionDescription: text,
  visible: visibleTrue,
})
export const AboutModel = model('About', aboutSchema)

const disciplinesSchema = new mongoose.Schema({
  eyebrow: text,
  title: text,
  description: text,
  items: mixedList,
  visible: visibleTrue,
})
export const DisciplinesModel = model('Disciplines', disciplinesSchema)

const trainingSchema = new mongoose.Schema({
  eyebrow: text,
  title: text,
  body: text,
  image: text,
  imageAlt: text,
  overlayText: text,
  pillars: mixedList,
  visible: visibleTrue,
})
export const TrainingModel = model('Training', trainingSchema)

const contactDetailsSchema = new mongoose.Schema({
  eyebrow: text,
  title: text,
  email: text,
  location: text,
  trainingHours: text,
  venueAddress: text,
  address: text,
  phone: text,
  mapEmbedUrl: text,
  directionsUrl: text,
  mapToggleLabel: text,
  directionsLabel: text,
  directionsNote: text,
  mapKicker: text,
  mapTitle: text,
  mapDescription: text,
  addressTitle: text,
  addressPlaceholder: text,
  description: text,
  visible: visibleTrue,
})
export const ContactDetailsModel = model('ContactDetails', contactDetailsSchema)

const footerSchema = new mongoose.Schema({
  brand: text,
  text,
  description: text,
  copyright: text,
  groups: mixedList,
  socialLinks: mixedList,
  visible: visibleTrue,
})
export const FooterModel = model('Footer', footerSchema)

const legalFields = {
  eyebrow: text,
  title: text,
  body: text,
  visible: visibleTrue,
}
export const PrivacyModel = model('Privacy', new mongoose.Schema(legalFields))
export const TermsModel = model('Terms', new mongoose.Schema(legalFields))

const navbarLabelsSchema = new mongoose.Schema({
  labels: { type: mongoose.Schema.Types.Mixed, default: {} },
  visible: visibleTrue,
})
export const NavbarLabelsModel = model('NavbarLabels', navbarLabelsSchema)

const settingsSchema = new mongoose.Schema({
  liveUpdatesSource: {
    type: String,
    enum: ['auto', 'manual', 'both'],
    default: 'auto',
  },
  partnersSectionVisible: { type: Boolean, default: true },
  partnersDisplayLimit: { type: Number, default: Number.MAX_SAFE_INTEGER },
  dojosVisible: { type: Boolean, default: true },
  newsDisplayLimit: { type: Number, default: Number.MAX_SAFE_INTEGER },
  liveUpdatesVisible: { type: Boolean, default: true },
  liveUpdatesDisplayLimit: { type: Number, default: Number.MAX_SAFE_INTEGER },
  achievementsDisplayLimit: { type: Number, default: Number.MAX_SAFE_INTEGER },
  galleryDisplayLimit: { type: Number, default: Number.MAX_SAFE_INTEGER },
  videosVisible: { type: Boolean, default: true },
  logo: text,
  theme: { type: mongoose.Schema.Types.Mixed, default: {} },
  fonts: { type: mongoose.Schema.Types.Mixed, default: {} },
  layout: { type: mongoose.Schema.Types.Mixed, default: {} },
})
export const SettingsModel = model('Settings', settingsSchema)
