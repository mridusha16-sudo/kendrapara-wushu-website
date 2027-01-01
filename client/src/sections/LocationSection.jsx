import './LocationSection.css'
import { useState } from 'react'
import SectionTitle from '../components/SectionTitle.jsx'
import { isSafeUrl } from '../utils/urls.js'

export default function LocationSection({ content }) {
  const copy = content.sections.location
  const [mapOpen, setMapOpen] = useState(false)
  const safeMapEmbedUrl = isSafeUrl(copy.mapEmbedUrl) ? copy.mapEmbedUrl : null
  const safeDirectionsUrl = isSafeUrl(copy.directionsUrl)
    ? copy.directionsUrl
    : '#'

  return (
    <section id="location" className="content-section location-section">
      <SectionTitle
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
      />
      <div className="location-layout">
        <div className="location-map-placeholder" role="status">
          {safeMapEmbedUrl && mapOpen ? (
            <iframe
              title={copy.mapTitle || 'Association Location Map'}
              src={safeMapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              style={{
                width: '100%',
                minHeight: '260px',
                border: 0,
                borderRadius: '0.75rem',
              }}
            />
          ) : (
            <>
              <span className="location-map-kicker">{copy.mapKicker}</span>
              <h3>{copy.mapTitle}</h3>
              <p>{copy.mapDescription}</p>
              {safeMapEmbedUrl && (
                <button
                  type="button"
                  className="outline-button"
                  onClick={() => setMapOpen(true)}
                >
                  Open interactive map
                </button>
              )}
            </>
          )}
        </div>
        <aside className="location-details">
          <h3>{copy.addressTitle}</h3>
          <p className="location-address-placeholder">
            {copy.addressPlaceholder}
          </p>
          <a
            className="location-directions"
            href={safeDirectionsUrl}
            target="_blank"
            rel="noreferrer"
          >
            {copy.directionsLabel}
            <span aria-hidden="true">↗</span>
          </a>
          <p className="location-note">{copy.directionsNote}</p>
        </aside>
      </div>
    </section>
  )
}
