import { useState } from 'react'
import EmptyState from './components/EmptyState.jsx'
import Footer from './components/Footer.jsx'
import Navbar from './components/Navbar.jsx'
import NewsTicker from './components/NewsTicker.jsx'
import SectionTitle from './components/SectionTitle.jsx'
import {
  announcementRecords,
  dojoRecords,
  enquiryTypes,
  eventRecords,
  faqItems,
  galleryAlbums,
  liveUpdatesSource,
  manualUpdateRecords,
  medalRecords,
  newsRecords,
  sponsorsAndPartnerships,
  videoRecords,
} from './data/sampleData.js'
import { orderedRecords, visibleRecords } from './data/records.js'
import './App.css'

function getLiveUpdateItems(source) {
  const automaticItems = [
    ...visibleRecords(newsRecords).map((record) => ({
      id: `news-${record.id}`,
      heading: record.headline,
      shortDescription: record.shortDescription,
      sourceType: 'News',
      link: '#news',
      displayOrder: record.displayOrder,
    })),
    ...visibleRecords(announcementRecords).map((record) => ({
      ...record,
      sourceType: 'Announcement',
    })),
  ]
  const manualItems = visibleRecords(manualUpdateRecords).map((record) => ({
    ...record,
    sourceType: 'Manual update',
  }))

  if (source === 'auto') {
    return automaticItems.sort(
      (first, second) => first.displayOrder - second.displayOrder,
    )
  }

  if (source === 'manual') {
    return manualItems.sort(
      (first, second) => first.displayOrder - second.displayOrder,
    )
  }

  if (source === 'both') {
    return [...automaticItems, ...manualItems].sort(
      (first, second) => first.displayOrder - second.displayOrder,
    )
  }

  return []
}

function SponsorsAndPartnerships() {
  const records = orderedRecords(sponsorsAndPartnerships)

  return (
    <section className="partners-strip" id="partners">
      <SectionTitle
        eyebrow="OUR SPORTING NETWORK"
        title="Sponsors & Partnerships"
        description="Verified organisation entries will appear here."
      />

      {records.length > 0 ? (
        <div className="partners-grid">
          {records.map((record) => (
            <article className="partner-item" key={record.id}>
              {record.logo && (
                <img className="partner-logo" src={record.logo} alt="" />
              )}
              <h3>{record.name}</h3>
              <p>{record.description}</p>
              {record.websiteUrl && (
                <a href={record.websiteUrl} target="_blank" rel="noreferrer">
                  Visit website
                </a>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="partner-empty-grid">
          <div>
            <p>No verified organisation entries are available to display.</p>
          </div>
        </div>
      )}
    </section>
  )
}

function Hero() {
  return (
    <section id="home" className="hero">
      <div className="hero-overlay">
        <div className="hero-content">
          <p className="eyebrow">
            OFFICIAL DISTRICT ASSOCIATION · KENDRAPARA, ODISHA
          </p>
          <h1>STRENGTH IN MOTION.</h1>
          <p>
            Building stronger athletes through the art, discipline and
            competitive spirit of Wushu.
          </p>
          <a href="#about" className="primary-button">
            Discover our mission
          </a>
          <a href="#training" className="outline-button">
            Explore training
          </a>
        </div>
      </div>
    </section>
  )
}

function DisciplinesSection() {
  const disciplines = [
    {
      label: '01 / Forms',
      title: 'Taolu',
      description: 'Forms-based Wushu discipline.',
      image: '/taolu.jpg',
    },
    {
      label: '02 / Combat',
      title: 'Sanda',
      description: 'Combat discipline within Wushu.',
      image: '/Sanda.jpg',
    },
  ]

  return (
    <section id="disciplines" className="content-section disciplines-section">
      <SectionTitle
        eyebrow="THE DISCIPLINES"
        title="Two paths. One spirit."
        description="Taolu and Sanda are the two documented Wushu disciplines."
      />
      <div className="discipline-grid">
        {disciplines.map((discipline) => (
          <article className="discipline-card" key={discipline.title}>
            <img
              src={discipline.image}
              alt={`${discipline.title} discipline`}
              loading="lazy"
              decoding="async"
            />
            <div className="discipline-overlay">
              <span>{discipline.label}</span>
              <h3>{discipline.title}</h3>
              <p>{discipline.description}</p>
              <a href="#training">Explore {discipline.title}</a>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function TrainingSection() {
  const trainingAreas = [
    'Technical foundations',
    'Athlete development',
    'Strength & conditioning',
    'Competition readiness',
  ]

  return (
    <section id="training" className="content-section training-section">
      <div className="training-heading">
        <SectionTitle
          eyebrow="TRAINING & DEVELOPMENT"
          title="Train with purpose. Grow with discipline."
          description="The documented training areas are listed below. Programme details await association confirmation."
        />
      </div>
      <div className="training-layout">
        <figure className="training-visual">
          <img
            src="/Dojo_training.jpg?v=20261213-cropped"
            alt="Wushu training in a dojo"
            loading="lazy"
            decoding="async"
          />
        </figure>
        <ol className="training-areas">
          {trainingAreas.map((area, index) => (
            <li key={area}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <h3>{area}</h3>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function DojosSection() {
  const dojos = orderedRecords(dojoRecords)

  return (
    <section id="dojos" className="content-section dojos-section">
      <SectionTitle
        eyebrow="TRAIN WITH US"
        title="Explore Dojos"
        description="Verified dojo and training-centre information will appear here."
      />
      <div className="dojos-layout">
        <figure className="dojo-visual">
          <img
            src="/Dojo_training.jpg?v=20261213-cropped"
            alt="A teacher guiding students during Wushu training"
            loading="lazy"
            decoding="async"
          />
        </figure>
        <div className="dojo-records">
          {dojos.length > 0 ? (
            dojos.map((dojo) => (
              <article className="dojo-card" key={dojo.id}>
                {dojo.image && (
                  <img
                    src={dojo.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                )}
                <span>{dojo.area}</span>
                <h3>{dojo.name}</h3>
                <p>{dojo.address}</p>
                <p>{dojo.timings}</p>
                <div className="dojo-disciplines">
                  {dojo.disciplines.map((discipline) => (
                    <span key={discipline}>{discipline}</span>
                  ))}
                </div>
                <p className="dojo-contact-note">{dojo.contactNote}</p>
              </article>
            ))
          ) : (
            <EmptyState
              title="No verified dojos are listed yet."
              description="Training-centre names, locations and schedules will be shown after the association confirms them."
            />
          )}
        </div>
      </div>
    </section>
  )
}

function LocationSection() {
  const mapsSearchUrl =
    'https://www.google.com/maps/search/?api=1&query=Kendrapara+District+Wushu+Association'

  return (
    <section id="location" className="content-section location-section">
      <SectionTitle
        eyebrow="FIND US"
        title="Our Location"
        description="The association’s official address and map location are awaiting confirmation."
      />
      <div className="location-layout">
        <div className="location-map-placeholder" role="status">
          <span className="location-map-kicker">MAP PLACEHOLDER</span>
          <h3>Official location awaiting confirmation</h3>
          <p>
            An embedded Google Map will be added when the association confirms
            its address or map coordinates.
          </p>
        </div>
        <aside className="location-details">
          <h3>Official address</h3>
          <p className="location-address-placeholder">
            Pending association confirmation.
          </p>
          <a
            className="location-directions"
            href={mapsSearchUrl}
            target="_blank"
            rel="noreferrer"
          >
            Get Directions
            <span aria-hidden="true">↗</span>
          </a>
          <p className="location-note">
            Google Maps will search by association name. This is not a verified
            location pin or route.
          </p>
        </aside>
      </div>
    </section>
  )
}

function EventsCalendar({ events }) {
  const [displayMonth, setDisplayMonth] = useState(() => {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth(), 1)
  })
  const [selectedDay, setSelectedDay] = useState(() => new Date().getDate())
  const year = displayMonth.getFullYear()
  const month = displayMonth.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cellCount = Math.ceil((firstDay + daysInMonth) / 7) * 7
  const calendarDays = Array.from(
    { length: cellCount },
    (_, index) => index - firstDay + 1,
  )
  const monthEvents = visibleRecords(events).filter(
    (event) =>
      event.year === year && event.month === month && Array.isArray(event.days),
  )
  const eventDays = new Set(
    monthEvents.flatMap((event) =>
      event.days.filter(
        (day) => Number.isInteger(day) && day >= 1 && day <= daysInMonth,
      ),
    ),
  )
  const selectedEvents = monthEvents.filter((event) =>
    event.days.includes(selectedDay),
  )

  function changeMonth(offset) {
    const nextMonth = new Date(year, month + offset, 1)
    setDisplayMonth(nextMonth)
    setSelectedDay(1)
  }

  return (
    <div className="event-calendar">
      <div className="calendar-header">
        <div>
          <span className="calendar-eyebrow">Event calendar</span>
          <h3>
            {displayMonth.toLocaleDateString(undefined, {
              month: 'long',
              year: 'numeric',
            })}
          </h3>
        </div>
        <div className="calendar-controls">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => changeMonth(-1)}
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => changeMonth(1)}
          >
            ›
          </button>
        </div>
      </div>

      <div className="calendar-content">
        <div className="calendar-month">
          <div className="calendar-weekdays">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="calendar-days">
            {calendarDays.map((day, index) => {
              if (day < 1 || day > daysInMonth) {
                return (
                  <span className="calendar-blank" key={`blank-${index}`} />
                )
              }

              const date = new Date(year, month, day)
              const dayEvents = monthEvents.filter((event) =>
                event.days.includes(day),
              )
              const isSelected = day === selectedDay
              const eventTitles = dayEvents
                .map((event) => event.title)
                .filter(Boolean)
                .join(', ')

              return (
                <button
                  type="button"
                  className={[
                    'calendar-day',
                    eventDays.has(day) && 'has-event',
                    isSelected && 'selected',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  key={date.toISOString()}
                  aria-label={`${date.toLocaleDateString()}${eventTitles ? `: ${eventTitles}` : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedDay(day)}
                >
                  {day}
                </button>
              )
            })}
          </div>
          {monthEvents.length > 0 && (
            <p className="calendar-legend">
              <span />
              Highlighted event date
            </p>
          )}
        </div>

        <div className="calendar-schedule">
          <span className="calendar-eyebrow">Highlighted schedule</span>
          {selectedEvents.length > 0 ? (
            selectedEvents.map((event) => (
              <article className="calendar-event" key={event.id}>
                <h4>{event.title}</h4>
                <p className="calendar-event-meta">
                  {[event.dateLabel, event.category, event.location]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <p>{event.description}</p>
              </article>
            ))
          ) : (
            <div className="calendar-empty">
              <h4>No scheduled events</h4>
              <p>
                {monthEvents.length === 0
                  ? `No verified events are published for ${displayMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}.`
                  : 'No events are scheduled for this date.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function EventsSection() {
  const events = orderedRecords(eventRecords)

  return (
    <section id="camps" className="content-section events-section">
      <SectionTitle
        eyebrow="CAMPS & EVENTS"
        title="Where training meets opportunity."
        description="Association event information will appear here once verified."
      />
      <div className="event-overview">
        <img
          src="/wushu_competition.jpg?v=20261213-cropped"
          alt="Wushu competition"
          loading="lazy"
          decoding="async"
        />
        {events.length > 0 ? (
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
                  <span>{event.dateLabel}</span>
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
            title="No verified events are published."
            description="Event names, dates, locations and programme details will appear here when confirmed."
          />
        )}
      </div>
      <EventsCalendar events={eventRecords} />
    </section>
  )
}

function NewsSection() {
  const news = orderedRecords(newsRecords)

  return (
    <section id="news" className="content-section news-section">
      <SectionTitle
        eyebrow="LATEST NEWS"
        title="News from the association."
        description="Association news will be displayed here after it is verified and published."
      />
      {news.length > 0 ? (
        <div className="news-grid">
          {news.map((item) => (
            <article className="news-card" key={item.id}>
              {item.coverImage && (
                <img
                  src={item.coverImage}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              )}
              <span>
                {[item.category, item.publicationDate]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
              <h3>{item.headline}</h3>
              <p>{item.shortDescription}</p>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No verified news is published."
          description="News articles will appear here after association-approved content is available."
        />
      )}
    </section>
  )
}

function LiveUpdatesSection() {
  const updates = getLiveUpdateItems(liveUpdatesSource)

  return (
    <section id="live-updates" className="content-section live-updates-section">
      <SectionTitle
        eyebrow="LIVE UPDATES"
        title="Stay up to date."
        description="Published updates will appear here when a display source is configured."
      />
      <NewsTicker items={updates} label="LIVE UPDATES" />
    </section>
  )
}

function AchievementsSection() {
  const medals = orderedRecords(medalRecords)
  const featuredMedals = medals.filter((medal) => medal.featured === true)

  if (medals.length === 0) {
    return (
      <section
        id="achievements"
        className="content-section achievements-section"
      >
        <SectionTitle
          eyebrow="OUR PRIDE"
          title="Every milestone tells a story."
          description="Achievement summaries will be calculated from verified individual medal records."
        />
        <div className="achievement-empty-layout">
          <img
            src="/medal_ceremony.jpg?v=20261213-cropped"
            alt="Medal ceremony"
            loading="lazy"
            decoding="async"
          />
          <EmptyState
            title="No verified medal records are available."
            description="Medal totals and competition summaries will appear when approved records are provided."
          />
        </div>
      </section>
    )
  }

  const medalCounts = medals.reduce(
    (counts, medal) => {
      if (Object.prototype.hasOwnProperty.call(counts, medal.medalType)) {
        counts[medal.medalType] += 1
      }
      return counts
    },
    { Gold: 0, Silver: 0, Bronze: 0 },
  )
  const competitionSummaries = Array.from(
    medals
      .reduce((groups, medal) => {
        const current = groups.get(medal.competitionName) || {
          name: medal.competitionName,
          Gold: 0,
          Silver: 0,
          Bronze: 0,
        }
        if (Object.prototype.hasOwnProperty.call(current, medal.medalType)) {
          current[medal.medalType] += 1
        }
        groups.set(medal.competitionName, current)
        return groups
      }, new Map())
      .values(),
  )

  return (
    <section id="achievements" className="content-section achievements-section">
      <SectionTitle
        eyebrow="OUR PRIDE"
        title="Every milestone tells a story."
        description="Medal totals are calculated from visible individual records."
      />
      <div className="medal-summary">
        {Object.entries(medalCounts).map(([type, count]) => (
          <div key={type}>
            <span>{type}</span>
            <strong>{count}</strong>
          </div>
        ))}
        <div>
          <span>Total medals</span>
          <strong>{medals.length}</strong>
        </div>
      </div>
      <div className="achievement-content">
        <div className="medal-highlights">
          <h3>Medal highlights</h3>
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
              title="No featured medals are selected."
              description="Featured highlights will appear when verified records are marked for display."
            />
          )}
        </div>
        <div className="competition-summaries">
          <h3>Competition summaries</h3>
          {competitionSummaries.map((competition) => (
            <div key={competition.name}>
              <strong>{competition.name}</strong>
              <span>
                Gold {competition.Gold} · Silver {competition.Silver} · Bronze{' '}
                {competition.Bronze}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function TestimonialsSection() {
  return (
    <section id="testimonials" className="content-section testimonials-section">
      <div className="testimonials-intro">
        <div>
          <span className="testimonials-eyebrow">Community voices</span>
          <h2>What our community says.</h2>
          <p>
            Verified community stories will be added when approved by their
            contributors.
          </p>
        </div>
        <span className="testimonials-status">Placeholder profiles</span>
      </div>
      <div className="testimonials-grid">
        {['01', '02', '03'].map((number, index) => (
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
            <p className="testimonial-copy">
              Verified testimonial pending contributor approval.
            </p>
            <div className="testimonial-person">
              <div
                className="testimonial-avatar-placeholder"
                role="img"
                aria-label="Profile photo placeholder"
              />
              <div>
                <p className="testimonial-name">Name pending approval</p>
                <p className="testimonial-role">Role pending confirmation</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function GallerySection() {
  const [selectedAlbumId, setSelectedAlbumId] = useState(null)
  const [selectedSubAlbumId, setSelectedSubAlbumId] = useState(null)
  const albums = orderedRecords(galleryAlbums)
  const selectedAlbum = albums.find((album) => album.id === selectedAlbumId)
  const subAlbums = selectedAlbum
    ? orderedRecords(selectedAlbum.subAlbums || [])
    : []
  const selectedSubAlbum = subAlbums.find(
    (subAlbum) => subAlbum.id === selectedSubAlbumId,
  )
  const photos = selectedSubAlbum
    ? orderedRecords(selectedSubAlbum.photos || [])
    : []

  function showAlbums() {
    setSelectedAlbumId(null)
    setSelectedSubAlbumId(null)
  }

  function showSubAlbums() {
    setSelectedSubAlbumId(null)
  }

  return (
    <section id="gallery" className="content-section gallery-section">
      <SectionTitle
        eyebrow="PHOTO GALLERY"
        title="Moments in motion."
        description="Browse verified photographs by album."
      />
      {(selectedAlbum || selectedSubAlbum) && (
        <nav className="gallery-breadcrumbs" aria-label="Gallery navigation">
          <button type="button" onClick={showAlbums}>
            All albums
          </button>
          {selectedAlbum && (
            <>
              <span aria-hidden="true">/</span>
              <button type="button" onClick={showSubAlbums}>
                {selectedAlbum.title}
              </button>
            </>
          )}
          {selectedSubAlbum && (
            <>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{selectedSubAlbum.title}</span>
            </>
          )}
        </nav>
      )}

      {!selectedAlbum ? (
        albums.length > 0 ? (
          <div className="gallery-grid">
            {albums.map((album) => (
              <button
                className="gallery-album-card"
                type="button"
                key={album.id}
                onClick={() => setSelectedAlbumId(album.id)}
              >
                {album.coverImage ? (
                  <img
                    src={album.coverImage}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <span className="gallery-image-placeholder">
                    Album image pending
                  </span>
                )}
                <span>{album.title}</span>
                <p>{album.description}</p>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No verified photo albums are available."
            description="Parent albums will appear here when approved photographs are provided."
          />
        )
      ) : !selectedSubAlbum ? (
        subAlbums.length > 0 ? (
          <div className="gallery-grid">
            {subAlbums.map((subAlbum) => (
              <button
                className="gallery-album-card"
                type="button"
                key={subAlbum.id}
                onClick={() => setSelectedSubAlbumId(subAlbum.id)}
              >
                {subAlbum.coverImage ? (
                  <img
                    src={subAlbum.coverImage}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <span className="gallery-image-placeholder">
                    Album image pending
                  </span>
                )}
                <span>{subAlbum.title}</span>
                <p>{subAlbum.description}</p>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No sub-albums are available."
            description="This album has no verified sub-albums yet."
          />
        )
      ) : photos.length > 0 ? (
        <div className="gallery-photo-grid">
          {photos.map((photo) => (
            <figure key={photo.id}>
              <img
                src={photo.image}
                alt={photo.caption}
                loading="lazy"
                decoding="async"
              />
              <figcaption>{photo.caption}</figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No photographs are available."
          description="Verified photographs for this sub-album will appear here."
        />
      )}
    </section>
  )
}

function VideosSection() {
  const categories = ['All', 'Taolu', 'Sanda', 'Camps & Events']
  const [selectedCategory, setSelectedCategory] = useState('All')
  const videos = orderedRecords(videoRecords).filter(
    (video) =>
      selectedCategory === 'All' || video.category === selectedCategory,
  )

  return (
    <section id="videos" className="content-section videos-section">
      <div className="videos-heading">
        <SectionTitle
          eyebrow="VIDEO LIBRARY"
          title="Wushu in action."
          description="Training demonstrations, discipline highlights and camp recaps will appear here when approved videos are available."
        />
        <div
          className="video-categories"
          aria-label="Filter videos by category"
        >
          {categories.map((category) => (
            <button
              type="button"
              key={category}
              aria-pressed={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
      </div>
      {videos.length > 0 ? (
        <div className="video-grid">
          {videos.map((video) => (
            <article className="video-card" key={video.id}>
              {video.thumbnail ? (
                <img
                  src={video.thumbnail}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div className="video-thumbnail-placeholder">
                  Video preview pending
                </div>
              )}
              <span>{video.category}</span>
              <h3>{video.title}</h3>
              <p>{video.description}</p>
              <p className="video-playback-note">
                Playback is unavailable until video integration is approved.
              </p>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No videos are available."
          description="No video URLs or approved video records have been provided."
        />
      )}
    </section>
  )
}

function FaqSection() {
  return (
    <section id="faqs" className="content-section faq-section">
      <div className="faq-layout">
        <div>
          <SectionTitle
            eyebrow="FREQUENTLY ASKED QUESTIONS"
            title="Everything you need to begin."
            description="Questions and answers will be published after association confirmation."
          />
          <a className="faq-contact-link" href="#contact">
            Ask another question
          </a>
        </div>
        <div className="faq-list">
          {faqItems.map((item, index) => (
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
          ))}
        </div>
      </div>
    </section>
  )
}

function ContactSection() {
  const [formStatus, setFormStatus] = useState('')

  function handlePreviewSubmit(event) {
    event.preventDefault()
    setFormStatus(
      'This form is a frontend preview. No message was sent or stored.',
    )
  }

  return (
    <section id="contact" className="content-section contact-section">
      <SectionTitle
        eyebrow="GET IN TOUCH"
        title="Let’s build the future of Wushu."
        description="Use this enquiry form preview. Official contact details are awaiting confirmation."
      />
      <div className="contact-layout">
        <aside className="contact-details">
          <h3>Contact details</h3>
          <EmptyState
            title="Details pending confirmation."
            description="Verified email, venue and location information have not been provided."
          />
        </aside>
        <form className="contact-form" onSubmit={handlePreviewSubmit}>
          <p className="form-notice">
            Preview only: this form does not transmit or store enquiries.
          </p>
          <div className="form-two-column">
            <label>
              Full name
              <input name="contactName" autoComplete="name" required />
            </label>
            <label>
              Email address
              <input
                name="contactEmail"
                type="email"
                autoComplete="email"
                required
              />
            </label>
            <label>
              Phone number <span>(optional)</span>
              <input name="contactPhone" type="tel" autoComplete="tel" />
            </label>
            <label>
              Enquiry type <span>(optional)</span>
              <select name="contactTopic" defaultValue="">
                <option value="">Select an enquiry type</option>
                {enquiryTypes.map((type) => (
                  <option value={type} key={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Message
            <textarea name="contactMessage" rows="5" required />
          </label>
          <button type="submit" className="contact-submit">
            Submit preview (not sent)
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

function LegalSection({ id, title }) {
  return (
    <section id={id} className="content-section legal-section">
      <div className="legal-content">
        <span className="legal-status">
          Draft placeholder — not association-approved
        </span>
        <h2>{title}</h2>
        <p>
          Approved {title.toLowerCase()} wording has not been supplied. This
          placeholder must be reviewed and approved by the association before
          publication.
        </p>
      </div>
    </section>
  )
}

function App() {
  const news = orderedRecords(newsRecords)

  return (
    <>
      <SponsorsAndPartnerships />
      <Navbar />
      <Hero />
      <NewsTicker items={news} label="LATEST UPDATES" />

      <main>
        <section id="about" className="content-section">
          <SectionTitle
            eyebrow="ABOUT US"
            title="Rooted in discipline. Built for progress."
            description="Learn about the Kendrapara District Wushu Association and its work to promote Wushu."
          />
        </section>

        <DisciplinesSection />
        <TrainingSection />
        <DojosSection />
        <LocationSection />
        <EventsSection />

        <section id="teachers" className="content-section">
          <SectionTitle
            eyebrow="OUR TEACHERS"
            title="Guidance at every level."
            description="Meet the coaches and teachers guiding Wushu athletes."
          />
          <div className="teacher-hierarchy" aria-label="Teacher hierarchy">
            <div className="teacher-tier teacher-tier-lead">
              <article className="teacher-role teacher-role-lead">
                Head Coach
              </article>
            </div>
            <span className="teacher-connector" aria-hidden="true" />
            <div className="teacher-tier teacher-tier-discipline">
              <article className="teacher-role">Senior Taolu Coach</article>
              <article className="teacher-role">Senior Sanda Coach</article>
            </div>
            <span className="teacher-connector" aria-hidden="true" />
            <div className="teacher-tier teacher-tier-support">
              <article className="teacher-role">Assistant Coach</article>
              <article className="teacher-role">Strength Coach</article>
              <article className="teacher-role">Athlete Trainer</article>
            </div>
          </div>
        </section>

        <NewsSection />
        <LiveUpdatesSection />
        <AchievementsSection />
        <TestimonialsSection />
        <GallerySection />
        <VideosSection />
        <FaqSection />
        <ContactSection />
        <LegalSection id="privacy" title="Privacy Policy" />
        <LegalSection id="terms" title="Terms & Conditions" />
      </main>

      <Footer />
    </>
  )
}

export default App
