import './EventsSection.css'
import EmptyState from '../components/EmptyState.jsx'

import EventsCalendar from '../components/EventsCalendar.jsx'
import AsyncDataState from '../components/AsyncDataState.jsx'
import SectionTitle from '../components/SectionTitle.jsx'
import { useAsyncData } from '../hooks/useAsyncData.js'
import { getEvents } from '../services/eventsService.js'
import { getImageUrl } from '../services/mediaService.js'
import { formatDateRange } from '../utils/dateRanges.js'

export default function EventsSection({ content }) {
  const copy = content.sections.events
  const { data: records, loading, error, retry } = useAsyncData(getEvents)
  const events = records || []

  return (
    <section id="camps" className="content-section events-section">
      <SectionTitle
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
      />
      <div className="event-overview">
        <img
          src={getImageUrl('/wushu-competition.webp')}
          alt={copy.imageAlt}
          loading="lazy"
          decoding="async"
        />
        {loading || error ? (
          <AsyncDataState
            loading={loading}
            error={error}
            retry={retry}
            copy={content.asyncData}
          />
        ) : events.length > 0 ? (
          <div className="event-record-grid">
            {events.map((event) => (
              <article className="event-record-card" key={event.id}>
                {event.image && (
                  <img
                    src={event.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                )}
                <div>
                  <span>
                    {formatDateRange(event.startDate, event.endDate) ||
                      copy.datePending}
                  </span>
                  <h3>{event.title}</h3>
                  <p>{event.category}</p>
                  <p>{event.location}</p>
                  <p>{event.description}</p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title={copy.emptyTitle}
            description={copy.emptyDescription}
          />
        )}
      </div>
      {!loading && !error && (
        <EventsCalendar events={events} content={content.calendar} />
      )}
    </section>
  )
}
