import './SponsorsSection.css'
import SectionTitle from '../components/SectionTitle.jsx'
import AsyncDataState from '../components/AsyncDataState.jsx'
import DetailsDialog from '../components/DetailsDialog.jsx'
import { useAsyncData } from '../hooks/useAsyncData.js'
import { getSponsorsAndPartnerships } from '../services/sponsorsService.js'
import { getImageUrl } from '../services/mediaService.js'
import { limitRecords } from '../utils/records.js'
import { isSafeUrl } from '../utils/urls.js'

export default function SponsorsSection({ content, displayLimit }) {
  const copy = content.sections.sponsors
  const {
    data: records,
    loading,
    error,
    retry,
  } = useAsyncData(getSponsorsAndPartnerships)
  const organisations = limitRecords(records || [], displayLimit)

  return (
    <section className="partners-strip" id="partners">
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
      ) : organisations.length > 0 ? (
        <div className="partners-grid">
          {organisations.map((record) => (
            <article className="partner-item" key={record.id}>
              {record.logo && (
                <img
                  className="partner-logo"
                  src={getImageUrl(record.logo)}
                  alt=""
                />
              )}
              <h3>{record.name}</h3>
              <p>{record.description}</p>
              <DetailsDialog
                triggerLabel={copy.viewDetails}
                triggerClassName="partner-details-button"
                closeLabel={content.detailsDialog.close}
                eyebrow={record.category}
                title={record.name}
                image={getImageUrl(record.logo)}
                imageAlt={record.name}
                description={record.description || copy.detailsPending}
                actionUrl={
                  isSafeUrl(record.websiteUrl) ? record.websiteUrl : undefined
                }
                actionLabel={copy.visitWebsite}
              />
            </article>
          ))}
        </div>
      ) : (
        <div className="partner-empty-grid">
          <div>
            <p>{copy.emptyDescription}</p>
          </div>
        </div>
      )}
    </section>
  )
}
