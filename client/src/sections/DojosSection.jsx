import './DojosSection.css'
import EmptyState from '../components/EmptyState.jsx'
import AsyncDataState from '../components/AsyncDataState.jsx'
import SectionTitle from '../components/SectionTitle.jsx'
import { useAsyncData } from '../hooks/useAsyncData.js'
import { getDojos } from '../services/dojosService.js'
import { getImageUrl } from '../services/mediaService.js'

export default function DojosSection({ content }) {
  const copy = content.sections.dojos
  const { data: records, loading, error, retry } = useAsyncData(getDojos)
  const dojos = records || []

  return (
    <section id="dojos" className="content-section dojos-section">
      <SectionTitle
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
      />
      <div className="dojos-layout">
        <figure className="dojo-visual">
          <img
            src={getImageUrl(copy.image)}
            alt={copy.imageAlt}
            loading="lazy"
            decoding="async"
          />
        </figure>
        <div className="dojo-records">
          {loading || error ? (
            <AsyncDataState
              loading={loading}
              error={error}
              retry={retry}
              copy={content.asyncData}
            />
          ) : dojos.length > 0 ? (
            dojos.map((dojo) => (
              <article className="dojo-card" key={dojo.id}>
                {dojo.image && (
                  <img
                    src={getImageUrl(dojo.image)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                )}
                <span>{dojo.area}</span>
                <h3>{dojo.name}</h3>
                <p>{dojo.address}</p>
                <p>{dojo.timings}</p>
                <div className="dojo-disciplines">
                  {dojo.disciplines.map((discipline) => (
                    <span key={discipline}>{discipline}</span>
                  ))}
                </div>
                <p className="dojo-contact-note">{dojo.contactNote}</p>
              </article>
            ))
          ) : (
            <EmptyState
              title={copy.emptyTitle}
              description={copy.emptyDescription}
            />
          )}
        </div>
      </div>
    </section>
  )
}
