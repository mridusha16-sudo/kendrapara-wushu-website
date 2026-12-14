import './HeroSection.css'
import { getImageUrl } from '../services/mediaService.js'

export default function HeroSection({ content }) {
  const hero = content.hero

  return (
    <section
      id="home"
      className="hero"
      style={{
        backgroundImage: `url('${getImageUrl('/hero-banner-page.webp')}')`,
      }}
    >
      <div className="hero-overlay">
        <div className="hero-content">
          <p className="eyebrow">{hero.eyebrow}</p>
          <h1>{hero.title}</h1>
          <p>{hero.description}</p>
          <a href={`#${hero.missionLink}`} className="primary-button">
            {hero.missionButton}
          </a>
          <a href={`#${hero.trainingLink}`} className="outline-button">
            {hero.trainingButton}
          </a>
        </div>
      </div>
    </section>
  )
}
