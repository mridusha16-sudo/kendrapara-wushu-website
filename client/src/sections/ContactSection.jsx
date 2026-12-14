import './ContactSection.css'
import { useState } from 'react'

import EmptyState from '../components/EmptyState.jsx'
import SectionTitle from '../components/SectionTitle.jsx'

export default function ContactSection({ content, site }) {
  const copy = content.sections.contact
  const [formStatus, setFormStatus] = useState('')

  function handlePreviewSubmit(event) {
    event.preventDefault()
    setFormStatus(copy.submittedPreview)
  }

  return (
    <section id="contact" className="content-section contact-section">
      <SectionTitle
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
      />
      <div className="contact-layout">
        <aside className="contact-details">
          <h3>{copy.detailsTitle}</h3>
          <EmptyState
            title={copy.emptyTitle}
            description={copy.emptyDescription}
          />
        </aside>
        <form className="contact-form" onSubmit={handlePreviewSubmit}>
          <p className="form-notice">{copy.formNotice}</p>
          <div className="form-two-column">
            <label>
              {copy.fullName}
              <input
                name="contactName"
                autoComplete="name"
                maxLength={100}
                required
              />
            </label>
            <label>
              {copy.emailAddress}
              <input
                name="contactEmail"
                type="email"
                autoComplete="email"
                maxLength={254}
                required
              />
            </label>
            <label>
              {copy.phoneNumber} <span>{copy.optional}</span>
              <input
                name="contactPhone"
                type="tel"
                autoComplete="tel"
                maxLength={20}
              />
            </label>
            <label>
              {copy.enquiryType} <span>{copy.optional}</span>
              <select name="contactTopic" defaultValue="">
                <option value="">{copy.selectEnquiryType}</option>
                {site.enquiryTypes.map((type) => (
                  <option value={type} key={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            {copy.message}
            <textarea
              name="contactMessage"
              rows="5"
              maxLength={2000}
              required
            />
          </label>
          <button type="submit" className="contact-submit">
            {copy.submit}
          </button>
          {formStatus && (
            <p className="form-status" role="status">
              {formStatus}
            </p>
          )}
        </form>
      </div>
    </section>
  )
}
