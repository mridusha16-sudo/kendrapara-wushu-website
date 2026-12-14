import './LegalSection.css'
export default function LegalSection({ content, draftLabel }) {
  return (
    <section id={content.id} className="content-section legal-section">
      <div className="legal-content">
        <span className="legal-status">{draftLabel}</span>
        <h2>{content.title}</h2>
        <p>{content.description}</p>
      </div>
    </section>
  )
}
