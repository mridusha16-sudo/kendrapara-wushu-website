import './NewsTicker.css'
import { useEffect, useState } from 'react'

export default function NewsTicker({
  items,
  label,
  copy,
  loading = false,
  error,
  retry,
}) {
  const [paused, setPaused] = useState(false)
  const updates = items

  useEffect(() => {
    if (error) console.error('Unable to load visitor updates', error)
  }, [error])

  return (
    <div className="ticker">
      <span className="ticker-label">{label}</span>
      {loading ? (
        <p className="ticker-empty" role="status">
          {copy.loading}
        </p>
      ) : error ? (
        <div className="ticker-request-error" role="alert">
          <p className="ticker-empty">{copy.error}</p>
          <button type="button" className="ticker-retry" onClick={retry}>
            {copy.retry}
          </button>
        </div>
      ) : updates.length > 0 ? (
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
            {paused ? copy.resume : copy.pause}
          </button>
        </>
      ) : (
        <p className="ticker-empty">{copy.empty}</p>
      )}
    </div>
  )
}
