import mongoose from 'mongoose'
export {
  AboutModel,
  ContactDetailsModel,
  DisciplinesModel,
  FooterModel,
  HeroModel,
  NavbarLabelsModel,
  PrivacyModel,
  SettingsModel,
  TermsModel,
  TrainingModel,
} from './sitePageModels.js'

const visibleTrue = { type: Boolean, default: true }
const orderField = { type: Number, default: 0 }

function isValidISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false
  const d = new Date(value + 'T00:00:00Z')
  return (
    d.getUTCFullYear() === Number(value.slice(0, 4)) &&
    d.getUTCMonth() === Number(value.slice(5, 7)) - 1 &&
    d.getUTCDate() === Number(value.slice(8, 10))
  )
}

// Sponsors & Partnerships — one unified collection (no separate type field)
const sponsorSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  logo: { type: String, default: '' },
  description: { type: String, default: '' },
  websiteUrl: { type: String, default: '' },
  visible: visibleTrue,
  displayOrder: orderField,
})
export const SponsorModel =
  mongoose.models.Sponsor || mongoose.model('Sponsor', sponsorSchema)

// Explore Dojos
const dojoSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  area: { type: String, default: '' },
  address: { type: String, default: '' },
  timings: { type: String, default: '' },
  disciplines: { type: [String], default: [] },
  contactNote: { type: String, default: '' },
  image: { type: String, default: '' },
  imageAlt: { type: String, default: '' },
  displayOrder: orderField,
  visible: visibleTrue,
})
export const DojoModel =
  mongoose.models.Dojo || mongoose.model('Dojo', dojoSchema)

// Camps & Events
const eventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  shortDescription: { type: String, default: '' },
  fullDescription: { type: String, default: '' },
  eventType: { type: String, default: '' },
  startDate: {
    type: String,
    validate: {
      validator: isValidISODate,
      message: 'startDate must be a valid YYYY-MM-DD date.',
    },
  },
  endDate: {
    type: String,
    validate: {
      validator: function (value) {
        if (!value) return true
        if (!isValidISODate(value)) return false
        if (!this.startDate) return true
        return new Date(value) >= new Date(this.startDate)
      },
      message: 'endDate must be a valid date on or after startDate.',
    },
  },
  venue: { type: String, default: '' },
  coverImage: { type: String, default: '' },
  coverImageAlt: { type: String, default: '' },
  registrationOrDetailsUrl: { type: String, default: '' },
  displayOrder: orderField,
  visible: visibleTrue,
})
export const EventModel =
  mongoose.models.Event || mongoose.model('Event', eventSchema)

// Teacher Hierarchy
const teacherSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  roleTitle: { type: String, default: '' },
  hierarchyLevel: { type: String, default: '' },
  discipline: { type: String, default: '' },
  shortBio: { type: String, default: '' },
  portraitImage: { type: String, default: '' },
  portraitImageAlt: { type: String, default: '' },
  displayOrder: orderField,
  visible: visibleTrue,
})
export const TeacherModel =
  mongoose.models.Teacher || mongoose.model('Teacher', teacherSchema)

// News (single source for News page, Home preview and ticker)
const newsSchema = new mongoose.Schema({
  headline: { type: String, required: true, trim: true },
  shortDescription: { type: String, default: '' },
  fullContent: { type: String, default: '' },
  coverImage: { type: String, default: '' },
  coverImageAlt: { type: String, default: '' },
  publicationDate: {
    type: String,
    validate: {
      validator: isValidISODate,
      message: 'publicationDate must be a valid YYYY-MM-DD date.',
    },
  },
  category: { type: String, default: '' },
  featured: { type: Boolean, default: false },
  displayOrder: orderField,
  visible: visibleTrue,
})
export const NewsModel =
  mongoose.models.News || mongoose.model('News', newsSchema)

// Announcements
const announcementSchema = new mongoose.Schema({
  heading: { type: String, required: true, trim: true },
  shortDescription: { type: String, default: '' },
  link: { type: String, default: '' },
  displayOrder: orderField,
  visible: visibleTrue,
})
export const AnnouncementModel =
  mongoose.models.Announcement ||
  mongoose.model('Announcement', announcementSchema)

// Manual Live Updates
const manualUpdateSchema = new mongoose.Schema({
  heading: { type: String, required: true, trim: true },
  shortDescription: { type: String, default: '' },
  link: { type: String, default: '' },
  displayOrder: orderField,
  visible: visibleTrue,
})
export const ManualUpdateModel =
  mongoose.models.ManualUpdate ||
  mongoose.model('ManualUpdate', manualUpdateSchema)

// Individual Medal Records (totals calculated from visible records)
const medalSchema = new mongoose.Schema({
  athleteName: { type: String, required: true, trim: true },
  competitionName: { type: String, default: '' },
  competitionYear: { type: Number, default: null },
  medalType: {
    type: String,
    enum: ['Gold', 'Silver', 'Bronze', ''],
    default: '',
  },
  discipline: { type: String, default: '' },
  eventCategory: { type: String, default: '' },
  photo: { type: String, default: '' },
  photoAlt: { type: String, default: '' },
  featured: { type: Boolean, default: false },
  displayOrder: orderField,
  visible: visibleTrue,
})
export const MedalModel =
  mongoose.models.Medal || mongoose.model('Medal', medalSchema)

// Testimonials
const testimonialSchema = new mongoose.Schema({
  quoteText: { type: String, default: '' },
  portraitImage: { type: String, default: '' },
  portraitImageAlt: { type: String, default: '' },
  authorName: { type: String, default: '' },
  authorRole: { type: String, default: '' },
  displayOrder: orderField,
  visible: visibleTrue,
})
export const TestimonialModel =
  mongoose.models.Testimonial ||
  mongoose.model('Testimonial', testimonialSchema)

// Gallery Parent Albums
const albumSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  coverImage: { type: String, default: '' },
  coverImageAlt: { type: String, default: '' },
  displayOrder: orderField,
  visible: visibleTrue,
})
export const AlbumModel =
  mongoose.models.Album || mongoose.model('Album', albumSchema)

// Gallery Sub-albums
const subAlbumSchema = new mongoose.Schema({
  parentAlbumId: { type: mongoose.Schema.Types.ObjectId, required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  coverImage: { type: String, default: '' },
  coverImageAlt: { type: String, default: '' },
  displayOrder: orderField,
  visible: visibleTrue,
})
export const SubAlbumModel =
  mongoose.models.SubAlbum || mongoose.model('SubAlbum', subAlbumSchema)

// Gallery Photographs
const photographSchema = new mongoose.Schema({
  subAlbumId: { type: mongoose.Schema.Types.ObjectId, default: null },
  caption: { type: String, default: '' },
  image: { type: String, default: '' },
  displayOrder: orderField,
  visible: visibleTrue,
})
export const PhotographModel =
  mongoose.models.Photograph || mongoose.model('Photograph', photographSchema)

// Videos (YouTube links only, no file uploads)
const videoSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  thumbnail: { type: String, default: '' },
  videoUrl: { type: String, default: '' },
  category: { type: String, default: '' },
  displayOrder: orderField,
  visible: visibleTrue,
})
export const VideoModel =
  mongoose.models.Video || mongoose.model('Video', videoSchema)

// FAQs
const faqSchema = new mongoose.Schema({
  question: { type: String, required: true, trim: true },
  answer: { type: String, default: '' },
  displayOrder: orderField,
  visible: visibleTrue,
})
export const FaqModel = mongoose.models.Faq || mongoose.model('Faq', faqSchema)

// Enquiry Types
const enquiryTypeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  displayOrder: orderField,
  visible: visibleTrue,
})
export const EnquiryTypeModel =
  mongoose.models.EnquiryType ||
  mongoose.model('EnquiryType', enquiryTypeSchema)

// Contact form messages (stored for the admin inbox)
const contactMessageSchema = new mongoose.Schema(
  {
    contactName: { type: String, default: '' },
    contactEmail: { type: String, default: '' },
    contactPhone: { type: String, default: '' },
    contactTopic: { type: String, default: '' },
    contactMessage: { type: String, default: '' },
    receivedAt: { type: Date, default: Date.now },
    visible: visibleTrue,
  },
  { timestamps: false },
)
contactMessageSchema.index({ receivedAt: 1 }, { expireAfterSeconds: 31536000 })
export const ContactMessageModel =
  mongoose.models.ContactMessage ||
  mongoose.model('ContactMessage', contactMessageSchema)
