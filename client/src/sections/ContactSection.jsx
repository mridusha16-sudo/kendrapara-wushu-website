import './ContactSection.css'
import { useState } from 'react'

import EmptyState from '../components/EmptyState.jsx'
import SectionTitle from '../components/SectionTitle.jsx'
import { submitContactEnquiry } from '../services/contactService.js'

export default function ContactSection({ content, site }) {
  const copy = content.sections.contact
  const [formState, setFormState] = useState({
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    contactTopic: '',
    contactMessage: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [formStatus, setFormStatus] = useState('')
  const [formError, setFormError] = useState('')

  const hasOfficialDetails = Boolean(
    copy.email || copy.venueAddress || copy.trainingHours,
  )

  function handleChange(event) {
    const { name, value } = event.target
    setFormState((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setFormError('')
    setFormStatus('')
    try {
      const result = await submitContactEnquiry(formState)
      if (result?.preview) {
        setFormStatus(copy.submittedPreview)
      } else {
        setFormStatus(
          result?.message ||
            'Thank you. Your enquiry has been received by the association.',
        )
        setFormState({
          contactName: '',
          contactEmail: '',
          contactPhone: '',
          contactTopic: '',
          contactMessage: '',
        })
      }
    } catch (error) {
      console.error('Contact form submission failed', error)
      setFormError(
        error.message ||
          'Unable to send your enquiry right now. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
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
          {hasOfficialDetails ? (
            <div className="contact-verified-details">
              {copy.email && (
                <p>
                  <strong>Email:</strong>{' '}
                  <a href={`mailto:${copy.email}`}>{copy.email}</a>
                </p>
              )}
              {copy.location && (
                <p>
                  <strong>Location:</strong> {copy.location}
                </p>
              )}
              {copy.trainingHours && (
                <p>
                  <strong>Training Hours:</strong> {copy.trainingHours}
                </p>
              )}
              {copy.venueAddress && (
                <p>
                  <strong>Venue:</strong> {copy.venueAddress}
                </p>
              )}
            </div>
          ) : (
            <EmptyState
              title={copy.emptyTitle}
              description={copy.emptyDescription}
            />
          )}
        </aside>
        <form className="contact-form" onSubmit={handleSubmit}>
          {!hasOfficialDetails && (
            <p className="form-notice">{copy.formNotice}</p>
          )}
          <div className="form-two-column">
            <label>
              {copy.fullName}
              <input
                name="contactName"
                autoComplete="name"
                maxLength={100}
                value={formState.contactName}
                onChange={handleChange}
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
                value={formState.contactEmail}
                onChange={handleChange}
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
                value={formState.contactPhone}
                onChange={handleChange}
              />
            </label>
            <label>
              {copy.enquiryType} <span>{copy.optional}</span>
              <select
                name="contactTopic"
                value={formState.contactTopic}
                onChange={handleChange}
              >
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
              value={formState.contactMessage}
              onChange={handleChange}
              required
            />
          </label>
          <button
            type="submit"
            className="contact-submit"
            disabled={submitting}
          >
            {submitting
              ? 'Sending...'
              : hasOfficialDetails
                ? 'Send enquiry'
                : copy.submit}
          </button>
          {formError && (
            <p className="form-status" role="alert">
              {formError}
            </p>
          )}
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
