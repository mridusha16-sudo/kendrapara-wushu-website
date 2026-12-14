import { useCallback, useEffect, useState } from 'react'

export function useAsyncData(loadData, initialData = null) {
  const [data, setData] = useState(initialData)
  const [loading, setLoading] = useState(initialData === null)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => {
    setLoading(true)
    setError(null)
    setAttempt((current) => current + 1)
  }, [])

  useEffect(() => {
    let active = true

    Promise.resolve()
      .then(loadData)
      .then((result) => {
        if (active) {
          setData(result)
          setError(null)
          setLoading(false)
        }
      })
      .catch((cause) => {
        if (active) {
          setError(cause instanceof Error ? cause : new Error(String(cause)))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [loadData, attempt])

  return { data, loading, error, retry }
}
