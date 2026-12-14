import './TeachersSection.css'
import SectionTitle from '../components/SectionTitle.jsx'

export default function TeachersSection({ content }) {
  const copy = content.sections.teachers
  const tiers = [
    { id: 'lead', label: 'Lead Coach' },
    { id: 'senior', label: 'Senior Coaches' },
    { id: 'support', label: 'Support Coaches' },
  ]

  return (
    <section id="teachers" className="content-section">
      <SectionTitle
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
      />
      <p className="teacher-verification-note">{copy.verificationNote}</p>
      <div className="teacher-hierarchy" aria-label={copy.hierarchyLabel}>
        {tiers.map((tier) => (
          <section
            className={`teacher-tier teacher-tier-${tier.id}`}
            key={tier.id}
          >
            <h3>{tier.label}</h3>
            <div className="teacher-card-grid">
              {copy.records
                .filter((teacher) => teacher.tier === tier.id)
                .map((teacher) => (
                  <article className="teacher-card" key={teacher.id}>
                    <span className="teacher-role">{teacher.role}</span>
                    {teacher.photo ? (
                      <img
                        className="teacher-photo"
                        src={teacher.photo}
                        alt={teacher.name}
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <div className="teacher-photo-placeholder">
                        {copy.photoPending}
                      </div>
                    )}
                    <h3>{teacher.name}</h3>
                    <p>{teacher.specialty}</p>
                  </article>
                ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  )
}
