import './TeachersSection.css'
import AsyncDataState from '../components/AsyncDataState.jsx'
import SectionTitle from '../components/SectionTitle.jsx'
import { useAsyncData } from '../hooks/useAsyncData.js'
import { getImageUrl } from '../services/mediaService.js'
import { getTeachers } from '../services/teachersService.js'

export default function TeachersSection({ content }) {
  const copy = content.sections.teachers
  const { data: records, loading, error, retry } = useAsyncData(getTeachers)
  const teachers = records || []

  return (
    <section id="teachers" className="content-section">
      <SectionTitle
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
      />
      <p className="teacher-verification-note">{copy.verificationNote}</p>
      {loading || error ? (
        <AsyncDataState
          loading={loading}
          error={error}
          retry={retry}
          copy={content.asyncData}
        />
      ) : (
        <div className="teacher-hierarchy" aria-label={copy.hierarchyLabel}>
          {copy.tiers.map((tier) => (
            <section
              className={`teacher-tier teacher-tier-${tier.id}`}
              key={tier.id}
            >
              <h3>{tier.label}</h3>
              <div className="teacher-card-grid">
                {teachers
                  .filter((teacher) => teacher.tier === tier.id)
                  .map((teacher) => (
                    <article className="teacher-card" key={teacher.id}>
                      <span className="teacher-role">{teacher.role}</span>
                      {teacher.photo ? (
                        <img
                          className="teacher-photo"
                          src={getImageUrl(teacher.photo)}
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
      )}
    </section>
  )
}
