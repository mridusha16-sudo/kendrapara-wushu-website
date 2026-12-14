import './EventsCalendar.css'
import { useState } from 'react'
import { getCalendarDays } from '../utils/calendarDays.js'
import {
  eventOverlapsMonth,
  formatDateRange,
  getEventDaysInMonth,
} from '../utils/dateRanges.js'

export default function EventsCalendar({ events, content }) {
  const [displayMonth, setDisplayMonth] = useState(() => {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth(), 1)
  })
  const [selectedDay, setSelectedDay] = useState(() => new Date().getDate())
  const year = displayMonth.getFullYear()
  const month = displayMonth.getMonth()
  const { calendarDays, daysInMonth } = getCalendarDays(year, month)
  const monthEvents = events.filter((event) =>
    eventOverlapsMonth(event, year, month),
  )
  const eventDays = new Set(
    monthEvents.flatMap((event) => getEventDaysInMonth(event, year, month)),
  )
  const selectedEvents = monthEvents.filter((event) =>
    getEventDaysInMonth(event, year, month).includes(selectedDay),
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
          <span className="calendar-eyebrow">{content.eyebrow}</span>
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
            aria-label={content.previousMonth}
            onClick={() => changeMonth(-1)}
          >
            ‹
          </button>
          <button
            type="button"
            aria-label={content.nextMonth}
            onClick={() => changeMonth(1)}
          >
            ›
          </button>
        </div>
      </div>

      <div className="calendar-content">
        <div className="calendar-month">
          <div className="calendar-weekdays">
            {content.weekdays.map((day) => (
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
                getEventDaysInMonth(event, year, month).includes(day),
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
              {content.highlightedDate}
            </p>
          )}
        </div>

        <div className="calendar-schedule">
          <span className="calendar-eyebrow">
            {content.highlightedSchedule}
          </span>
          {selectedEvents.length > 0 ? (
            selectedEvents.map((event) => (
              <article className="calendar-event" key={event.id}>
                <h4>{event.title}</h4>
                <p className="calendar-event-meta">
                  {[
                    formatDateRange(event.startDate, event.endDate),
                    event.category,
                    event.location,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <p>{event.description}</p>
              </article>
            ))
          ) : (
            <div className="calendar-empty">
              <h4>{content.noScheduledEvents}</h4>
              <p>
                {monthEvents.length === 0
                  ? content.noEventsPublished.replace(
                      '{month}',
                      displayMonth.toLocaleDateString(undefined, {
                        month: 'long',
                        year: 'numeric',
                      }),
                    )
                  : content.noEventsOnDate}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
