import express from 'express'

export function createContentRouter() {
  const router = express.Router()
  router.get('/sponsors', async (req, res) => {
    res.json({ items: [] })
  })
  router.get('/hero', async (req, res) => {
    res.json({ title: '', subtitle: '', imageUrl: '' })
  })
  return router
}
