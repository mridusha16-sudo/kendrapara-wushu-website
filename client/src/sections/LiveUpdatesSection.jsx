import { useCallback } from 'react'
import SectionTitle from '../components/SectionTitle.jsx'
import NewsTicker from '../components/NewsTicker.jsx'
import { useAsyncData } from '../hooks/useAsyncData.js'
import { getLiveUpdates } from '../services/newsService.js'
import { limitRecords } from '../utils/records.js'

export default function LiveUpdatesSection({ content, config }) {
  const copy = content.sections.liveUpdates
  const loadUpdates = useCallback(
    () => getLiveUpdates({ source: config.liveUpdatesSource }),
    [config.liveUpdatesSource],
  )
  const { data, loading, error, retry } = useAsyncData(loadUpdates)
  const updates = limitRecords(data || [], config.liveUpdatesDisplayLimit)

  return (
    <section id="live-updates" className="content-section live-updates-section">
      <SectionTitle
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
      />
      <NewsTicker
        items={updates || []}
        label={content.ticker.liveLabel}
        copy={content.ticker}
        loading={loading}
        error={error}
        retry={retry}
      />
    </section>
  )
}
