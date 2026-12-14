import './TrainingSection.css'
import SectionTitle from '../components/SectionTitle.jsx'
import { getImageUrl } from '../services/mediaService.js'

export default function TrainingSection({ content }) {
  const copy = content.sections.training

  return (
    <section id="training" className="content-section training-section">
      <div className="training-heading">
        <SectionTitle
          eyebrow={copy.eyebrow}
          title={copy.title}
          description={copy.description}
        />
      </div>
      <div className="training-layout">
        <figure className="training-visual">
          <img
            src={getImageUrl('/dojo-training.webp')}
            alt={copy.imageAlt}
            loading="lazy"
            decoding="async"
          />
        </figure>
        <ol className="training-areas">
          {copy.areas.map((area, index) => (
            <li key={area}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <h3>{area}</h3>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
