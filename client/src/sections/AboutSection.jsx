import './AboutSection.css'
import SectionTitle from '../components/SectionTitle.jsx'
import { getImageUrl } from '../services/mediaService.js'

export default function AboutSection({ content }) {
  const copy = content.sections.about

  return (
    <section id="about" className="content-section about-section">
      <SectionTitle
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
      />
      <div className="about-story">
        <div className="about-story-copy">
          <h3>{copy.storyHeading}</h3>
          <p>{copy.storyText}</p>
          <a
            className="primary-button about-learn-more"
            href={`#${copy.learnMoreLink}`}
          >
            {copy.learnMoreLabel}
          </a>
        </div>
        <figure className="about-story-visual">
          <img
            src={getImageUrl(copy.storyImage)}
            alt={copy.storyImageAlt}
            loading="lazy"
            decoding="async"
          />
          <span className="about-story-badge">{copy.storyBadge}</span>
          <figcaption>{copy.storyCaption}</figcaption>
        </figure>
      </div>
      <div className="about-mission-grid">
        {copy.missionCards.map((card) => (
          <article className="about-mission-card" key={card.title}>
            <span className="about-mission-number">{card.number}</span>
            <h3>{card.title}</h3>
            <p>{card.description}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
