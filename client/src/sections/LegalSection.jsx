import './LegalSection.css'

export default function LegalSection({ content, draftLabel }) {
  const showDraft = content.isDraft !== false

  return (
    <section id={content.id} className="content-section legal-section">
      <div className="legal-content">
        {showDraft && <span className="legal-status">{draftLabel}</span>}
        {content.eyebrow && !showDraft && (
          <span className="legal-status">{content.eyebrow}</span>
        )}
        <h2>{content.title}</h2>
        {content.body ? (
          <div
            className="legal-body"
            dangerouslySetInnerHTML={{ __html: content.body }}
          />
        ) : (
          <p>{content.description}</p>
        )}
      </div>
    </section>
  )
}
