import './AchievementsSection.css'
import EmptyState from '../components/EmptyState.jsx'
import AsyncDataState from '../components/AsyncDataState.jsx'
import SectionTitle from '../components/SectionTitle.jsx'
import { useAsyncData } from '../hooks/useAsyncData.js'
import { getAchievements } from '../services/achievementsService.js'
import { getMedalSummary } from '../utils/medalSummary.js'
import { getImageUrl } from '../services/mediaService.js'
import { limitRecords } from '../utils/records.js'

export default function AchievementsSection({ content, displayLimit }) {
  const copy = content.sections.achievements
  const { data: records, loading, error, retry } = useAsyncData(getAchievements)
  const medals = records || []
  const featuredMedals = limitRecords(
    medals.filter((medal) => medal.featured === true),
    displayLimit,
  )

  return (
    <section id="achievements" className="content-section achievements-section">
      <SectionTitle
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={
          !loading && !error && medals.length > 0
            ? copy.verifiedDescription
            : copy.emptyDescription
        }
      />
      {loading || error ? (
        <div className="achievement-empty-layout">
          <img
            src={getImageUrl('/medal-ceremony.webp')}
            alt={copy.imageAlt}
            loading="lazy"
            decoding="async"
          />
          <AsyncDataState
            loading={loading}
            error={error}
            retry={retry}
            copy={content.asyncData}
          />
        </div>
      ) : medals.length === 0 ? (
        <div className="achievement-empty-layout">
          <img
            src={getImageUrl('/medal-ceremony.webp')}
            alt={copy.imageAlt}
            loading="lazy"
            decoding="async"
          />
          <EmptyState title={copy.emptyTitle} description={copy.emptyMessage} />
        </div>
      ) : (
        <AchievementRecords
          medals={medals}
          featuredMedals={featuredMedals}
          copy={copy}
        />
      )}
    </section>
  )
}

function AchievementRecords({ medals, featuredMedals, copy }) {
  const { medalCounts, competitionSummaries } = getMedalSummary(medals)

  return (
    <>
      <div className="medal-summary">
        {Object.entries(medalCounts).map(([type, count]) => (
          <div key={type}>
            <span>{type}</span>
            <strong>{count}</strong>
          </div>
        ))}
        <div>
          <span>{copy.totalMedals}</span>
          <strong>{medals.length}</strong>
        </div>
      </div>
      <div className="achievement-content">
        <div className="medal-highlights">
          <h3>{copy.medalHighlights}</h3>
          {featuredMedals.length > 0 ? (
            featuredMedals.map((medal) => (
              <article className="medal-card" key={medal.id}>
                {medal.photo && (
                  <img
                    src={medal.photo}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                )}
                <span>{medal.medalType}</span>
                <h4>{medal.athleteName}</h4>
                <p>
                  {medal.competitionName} · {medal.competitionYear}
                </p>
                <p>
                  {medal.discipline} · {medal.eventCategory}
                </p>
              </article>
            ))
          ) : (
            <EmptyState
              title={copy.noFeaturedTitle}
              description={copy.noFeaturedDescription}
            />
          )}
        </div>
        <div className="competition-summaries">
          <h3>{copy.competitionSummaries}</h3>
          {competitionSummaries.map((competition) => (
            <div key={competition.name}>
              <strong>{competition.name}</strong>
              <span>
                {copy.gold} {competition.Gold} · {copy.silver}{' '}
                {competition.Silver} · {copy.bronze} {competition.Bronze}
              </span>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
