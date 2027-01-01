import './TestimonialsSection.css'
import AsyncDataState from '../components/AsyncDataState.jsx'
import { useAsyncData } from '../hooks/useAsyncData.js'
import { getImageUrl } from '../services/mediaService.js'
import { getTestimonials } from '../services/testimonialsService.js'

export default function TestimonialsSection({ content }) {
  const copy = content.sections.testimonials
  const { data: records, loading, error, retry } = useAsyncData(getTestimonials)
  const liveTestimonials = records || []

  const cards =
    liveTestimonials.length > 0
      ? liveTestimonials.map((item, idx) => ({
          id: item.id,
          number: String(idx + 1).padStart(2, '0'),
          quote: item.quoteText,
          name: item.authorName,
          role: item.authorRole || '',
          portrait: item.portraitImage,
          portraitAlt: item.portraitAlt || item.authorName,
        }))
      : copy.numbers.map((number) => ({
          id: number,
          number,
          quote: copy.quote,
          name: copy.name,
          role: copy.role,
          portrait: null,
          portraitAlt: copy.profileImageAlt,
        }))

  return (
    <section id="testimonials" className="content-section testimonials-section">
      <div className="testimonials-intro">
        <div>
          <span className="testimonials-eyebrow">{copy.eyebrow}</span>
          <h2>{copy.title}</h2>
          <p>{copy.description}</p>
        </div>
        {!loading && !error && liveTestimonials.length === 0 && (
          <span className="testimonials-status">{copy.status}</span>
        )}
      </div>
      {loading || error ? (
        <AsyncDataState
          loading={loading}
          error={error}
          retry={retry}
          copy={content.asyncData}
        />
      ) : (
        <div className="testimonials-grid">
          {cards.map((card, index) => (
            <article
              className={`testimonial-card ${index % 3 === 1 ? 'testimonial-card-dark' : 'testimonial-card-light'}`}
              key={card.id}
            >
              <div className="testimonial-card-top">
                <span className="testimonial-quote-mark" aria-hidden="true">
                  “
                </span>
                <span className="testimonial-number">{card.number}</span>
              </div>
              <p className="testimonial-copy">{card.quote}</p>
              <div className="testimonial-person">
                {card.portrait ? (
                  <img
                    className="testimonial-avatar-placeholder"
                    src={getImageUrl(card.portrait)}
                    alt={card.portraitAlt}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div
                    className="testimonial-avatar-placeholder"
                    role="img"
                    aria-label={card.portraitAlt}
                  />
                )}
                <div>
                  <p className="testimonial-name">{card.name}</p>
                  {card.role && <p className="testimonial-role">{card.role}</p>}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
