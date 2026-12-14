import assert from 'node:assert/strict'
import test from 'node:test'
import { getMedalSummary } from '../client/src/utils/medalSummary.js'

test('medal summary counts medals overall and per competition', () => {
  const { medalCounts, competitionSummaries } = getMedalSummary([
    { medalType: 'Gold', competitionName: 'District Meet' },
    { medalType: 'Silver', competitionName: 'District Meet' },
    { medalType: 'Bronze', competitionName: 'State Meet' },
  ])

  assert.deepEqual(medalCounts, { Gold: 1, Silver: 1, Bronze: 1 })
  assert.deepEqual(competitionSummaries, [
    { name: 'District Meet', Gold: 1, Silver: 1, Bronze: 0 },
    { name: 'State Meet', Gold: 0, Silver: 0, Bronze: 1 },
  ])
})

test('empty medal records produce zero totals and no competition summaries', () => {
  assert.deepEqual(getMedalSummary([]), {
    medalCounts: { Gold: 0, Silver: 0, Bronze: 0 },
    competitionSummaries: [],
  })
})
