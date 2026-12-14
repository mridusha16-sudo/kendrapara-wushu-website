import './TestimonialsSection.css'
export default function TestimonialsSection({ content }) {
  const copy = content.sections.testimonials

  return (
    <section id="testimonials" className="content-section testimonials-section">
      <div className="testimonials-intro">
        <div>
          <span className="testimonials-eyebrow">{copy.eyebrow}</span>
          <h2>{copy.title}</h2>
          <p>{copy.description}</p>
        </div>
        <span className="testimonials-status">{copy.status}</span>
      </div>
      <div className="testimonials-grid">
        {copy.numbers.map((number, index) => (
          <article
            className={`testimonial-card ${index === 1 ? 'testimonial-card-dark' : 'testimonial-card-light'}`}
            key={number}
          >
            <div className="testimonial-card-top">
              <span className="testimonial-quote-mark" aria-hidden="true">
                “
              </span>
              <span className="testimonial-number">{number}</span>
            </div>
            <p className="testimonial-copy">{copy.quote}</p>
            <div className="testimonial-person">
              <div
                className="testimonial-avatar-placeholder"
                role="img"
                aria-label={copy.profileImageAlt}
              />
              <div>
                <p className="testimonial-name">{copy.name}</p>
                <p className="testimonial-role">{copy.role}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
