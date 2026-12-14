import './LocationSection.css'
import SectionTitle from '../components/SectionTitle.jsx'

export default function LocationSection({ content }) {
  const copy = content.sections.location
  const mapsSearchUrl =
    'https://www.google.com/maps/search/?api=1&query=Kendrapara+District+Wushu+Association'

  return (
    <section id="location" className="content-section location-section">
      <SectionTitle
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
      />
      <div className="location-layout">
        <div className="location-map-placeholder" role="status">
          <span className="location-map-kicker">{copy.mapKicker}</span>
          <h3>{copy.mapTitle}</h3>
          <p>{copy.mapDescription}</p>
        </div>
        <aside className="location-details">
          <h3>{copy.addressTitle}</h3>
          <p className="location-address-placeholder">
            {copy.addressPlaceholder}
          </p>
          <a
            className="location-directions"
            href={mapsSearchUrl}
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
