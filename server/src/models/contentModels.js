import mongoose from 'mongoose'

const sponsorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  logoUrl: { type: String, default: '' },
  websiteUrl: { type: String, default: '' },
  visible: { type: Boolean, default: true },
  displayOrder: { type: Number, default: 0 },
})

export const SponsorModel =
  mongoose.models.Sponsor || mongoose.model('Sponsor', sponsorSchema)

const heroSchema = new mongoose.Schema({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  imageUrl: { type: String, default: '' },
  visible: { type: Boolean, default: true },
})

export const HeroModel =
  mongoose.models.Hero || mongoose.model('Hero', heroSchema)

const aboutSchema = new mongoose.Schema({
  title: { type: String, default: '' },
  body: { type: String, default: '' },
  visible: { type: Boolean, default: true },
})
export const AboutModel =
  mongoose.models.About || mongoose.model('About', aboutSchema)

const disciplinesSchema = new mongoose.Schema({
  title: { type: String, default: '' },
  items: { type: [String], default: [] },
  visible: { type: Boolean, default: true },
})
export const DisciplinesModel =
  mongoose.models.Disciplines ||
  mongoose.model('Disciplines', disciplinesSchema)

const trainingSchema = new mongoose.Schema({
  title: { type: String, default: '' },
  body: { type: String, default: '' },
  visible: { type: Boolean, default: true },
})
export const TrainingModel =
  mongoose.models.Training || mongoose.model('Training', trainingSchema)

const contactDetailsSchema = new mongoose.Schema({
  address: { type: String, default: '' },
  phone: { type: String, default: '' },
  email: { type: String, default: '' },
  mapUrl: { type: String, default: '' },
  visible: { type: Boolean, default: true },
})
export const ContactDetailsModel =
  mongoose.models.ContactDetails ||
  mongoose.model('ContactDetails', contactDetailsSchema)

const footerSchema = new mongoose.Schema({
  text: { type: String, default: '' },
  visible: { type: Boolean, default: true },
})
export const FooterModel =
  mongoose.models.Footer || mongoose.model('Footer', footerSchema)

const privacySchema = new mongoose.Schema({
  title: { type: String, default: '' },
  body: { type: String, default: '' },
  visible: { type: Boolean, default: true },
})
export const PrivacyModel =
  mongoose.models.Privacy || mongoose.model('Privacy', privacySchema)

const termsSchema = new mongoose.Schema({
  title: { type: String, default: '' },
  body: { type: String, default: '' },
  visible: { type: Boolean, default: true },
})
export const TermsModel =
  mongoose.models.Terms || mongoose.model('Terms', termsSchema)

const navbarLabelsSchema = new mongoose.Schema({
  labels: { type: mongoose.Schema.Types.Mixed, default: {} },
  visible: { type: Boolean, default: true },
})
export const NavbarLabelsModel =
  mongoose.models.NavbarLabels ||
  mongoose.model('NavbarLabels', navbarLabelsSchema)
