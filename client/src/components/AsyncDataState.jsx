import './AsyncDataState.css'
import { useEffect } from 'react'
import EmptyState from './EmptyState.jsx'

export default function AsyncDataState({ loading, error, retry, copy }) {
  useEffect(() => {
    if (error) console.error('Unable to load visitor content', error)
  }, [error])

  if (!loading && !error) return null

  return (
    <div className="async-data-state">
      <EmptyState
        title={error ? copy.errorTitle : copy.loadingTitle}
        description={error ? copy.errorDescription : copy.loadingDescription}
        role={error ? 'alert' : 'status'}
      />
      {error && (
        <button type="button" className="primary-button" onClick={retry}>
          {copy.retry}
        </button>
      )}
    </div>
  )
}
