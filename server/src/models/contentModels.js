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
