import express from 'express'
import {
  AboutModel,
  DisciplinesModel,
  TrainingModel,
  ContactDetailsModel,
  FooterModel,
  PrivacyModel,
  TermsModel,
  NavbarLabelsModel,
} from '../models/contentModels.js'

export function createContentRouter() {
  const router = express.Router()
  const single = (Model) => async (req, res) => {
    const doc = await Model.findOne({ visible: true }).lean()
    res.json(doc || {})
  }
  router.get('/sponsors', async (req, res) => {
    res.json({ items: [] })
  })
  router.get('/hero', async (req, res) => {
    res.json({ title: '', subtitle: '', imageUrl: '' })
  })
  router.get('/about', single(AboutModel))
  router.get('/disciplines', single(DisciplinesModel))
  router.get('/training', single(TrainingModel))
  router.get('/contact-details', single(ContactDetailsModel))
  router.get('/footer', single(FooterModel))
  router.get('/privacy', single(PrivacyModel))
  router.get('/terms', single(TermsModel))
  router.get('/navbar-labels', single(NavbarLabelsModel))
  return router
}
