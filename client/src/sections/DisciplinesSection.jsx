import './DisciplinesSection.css'
import SectionTitle from '../components/SectionTitle.jsx'
import { getImageUrl } from '../services/mediaService.js'

export default function DisciplinesSection({ content }) {
  const copy = content.sections.disciplines

  return (
    <section id="disciplines" className="content-section disciplines-section">
      <SectionTitle
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
      />
      <div className="discipline-grid">
        {copy.items.map((discipline) => (
          <article className="discipline-card" key={discipline.title}>
            <img
              src={getImageUrl(discipline.image)}
              alt={discipline.imageAlt}
              loading="lazy"
              decoding="async"
            />
            <div className="discipline-overlay">
              <span>{discipline.label}</span>
              <h3>{discipline.title}</h3>
              <p>{discipline.description}</p>
              <a href={`#${discipline.link}`}>{discipline.linkLabel}</a>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
