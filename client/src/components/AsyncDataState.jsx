import './AsyncDataState.css'
import EmptyState from './EmptyState.jsx'

export default function AsyncDataState({ loading, error, retry, copy }) {
  if (!loading && !error) return null

  return (
    <div className="async-data-state">
      <EmptyState
        title={error ? copy.errorTitle : copy.loadingTitle}
        description={error ? error.message : copy.loadingDescription}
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
