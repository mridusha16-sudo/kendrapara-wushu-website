import { useState } from 'react'

export default function NewsTicker({ items, label }) {
  const [paused, setPaused] = useState(false)
  const updates = items

  return (
    <div className="ticker">
      <span className="ticker-label">{label}</span>
      {updates.length > 0 ? (
        <>
          <div className="ticker-window">
            <div className={`ticker-content${paused ? ' is-paused' : ''}`}>
              {[...updates, ...updates].map((item, index) => (
                <span
                  key={`${item.id}-${index}`}
                  aria-hidden={index >= updates.length}
                >
                  {item.headline || item.heading}
                </span>
              ))}
            </div>
          </div>
          <button
            type="button"
            className="ticker-toggle"
            aria-pressed={paused}
            onClick={() => setPaused((isPaused) => !isPaused)}
          >
            {paused ? 'Resume' : 'Pause'}
          </button>
        </>
      ) : (
        <p className="ticker-empty">
          No verified updates are available to display.
        </p>
      )}
    </div>
  )
}
