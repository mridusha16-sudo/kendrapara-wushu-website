import NewsTicker from '../components/NewsTicker.jsx'
import { useAsyncData } from '../hooks/useAsyncData.js'
import { getNews } from '../services/newsService.js'

export default function LatestUpdatesTickerSection({ content }) {
  const { data: news, loading, error, retry } = useAsyncData(getNews)

  return (
    <NewsTicker
      items={news || []}
      copy={content.ticker}
      label={content.ticker.latestLabel}
      loading={loading}
      error={error}
      retry={retry}
    />
  )
}
