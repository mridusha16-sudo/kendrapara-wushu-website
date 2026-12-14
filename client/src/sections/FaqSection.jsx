import './FaqSection.css'
import SectionTitle from '../components/SectionTitle.jsx'
import AsyncDataState from '../components/AsyncDataState.jsx'
import { useAsyncData } from '../hooks/useAsyncData.js'
import { getFaqs } from '../services/faqsService.js'

export default function FaqSection({ content }) {
  const copy = content.sections.faqs
  const { data: faqItems, loading, error, retry } = useAsyncData(getFaqs)

  return (
    <section id="faqs" className="content-section faq-section">
      <div className="faq-layout">
        <div>
          <SectionTitle
            eyebrow={copy.eyebrow}
            title={copy.title}
            description={copy.description}
          />
          <a className="faq-contact-link" href="#contact">
            {copy.contactLink}
          </a>
        </div>
        <div className="faq-list">
          {loading || error ? (
            <AsyncDataState
              loading={loading}
              error={error}
              retry={retry}
              copy={content.asyncData}
            />
          ) : (
            (faqItems || []).map((item, index) => (
              <details className="faq-item" key={item.id}>
                <summary>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <strong>{item.question}</strong>
                  <span className="faq-plus" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p>{item.answer}</p>
              </details>
            ))
          )}
        </div>
      </div>
    </section>
  )
}
