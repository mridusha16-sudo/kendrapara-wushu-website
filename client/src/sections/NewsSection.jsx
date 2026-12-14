import './NewsSection.css'
import EmptyState from '../components/EmptyState.jsx'
import AsyncDataState from '../components/AsyncDataState.jsx'
import DetailsDialog from '../components/DetailsDialog.jsx'
import SectionTitle from '../components/SectionTitle.jsx'
import { useAsyncData } from '../hooks/useAsyncData.js'
import { getNews } from '../services/newsService.js'
import { getImageUrl } from '../services/mediaService.js'
import { formatDate } from '../utils/dateRanges.js'
import { limitRecords } from '../utils/records.js'

export default function NewsSection({ content, displayLimit }) {
  const copy = content.sections.news
  const { data: records, loading, error, retry } = useAsyncData(getNews)
  const news = limitRecords(records || [], displayLimit)

  return (
    <section id="news" className="content-section news-section">
      <SectionTitle
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
      />
      {loading || error ? (
        <AsyncDataState
          loading={loading}
          error={error}
          retry={retry}
          copy={content.asyncData}
        />
      ) : news.length > 0 ? (
        <div className="news-grid">
          {news.map((item) => (
            <article className="news-card" key={item.id}>
              {item.coverImage && (
                <img
                  src={getImageUrl(item.coverImage)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              )}
              <span>
                {[
                  item.category,
                  formatDate(item.publicationDate) || copy.datePending,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
              <h3>{item.headline}</h3>
              <p>{item.shortDescription}</p>
              <DetailsDialog
                triggerLabel={copy.readUpdate}
                triggerClassName="news-read-button"
                closeLabel={content.detailsDialog.close}
                eyebrow={[
                  item.category,
                  formatDate(item.publicationDate) || copy.datePending,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                title={item.headline}
                image={getImageUrl(item.coverImage)}
                imageAlt={item.headline}
                description={item.fullContent || copy.articlePending}
              />
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title={copy.emptyTitle}
          description={copy.emptyDescription}
        />
      )}
    </section>
  )
}
