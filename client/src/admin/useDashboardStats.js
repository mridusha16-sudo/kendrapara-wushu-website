import { useCallback, useEffect, useState } from 'react'
import { requestJson } from './adminApi.js'

export function useDashboardStats(modules, permissions) {
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => {
    setLoading(true)
    setAttempt((current) => current + 1)
  }, [])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      const results = await Promise.all(
        modules
          .filter((module) => permissions.includes(module.permission))
          .map(async (module) => {
            try {
              const data = await requestJson(`${module.endpoint}?page=1`)
              if (!Number.isFinite(data?.total) || data.total < 0) {
                throw new Error('Invalid dashboard count.')
              }
              return [module.key, data.total]
            } catch (failure) {
              console.error(`Failed to load ${module.key} count`, failure)
              return [module.key, null]
            }
          }),
      )
      if (!cancelled) {
        setStats(Object.fromEntries(results))
        setError(
          results.some(([, count]) => count === null)
            ? 'Some dashboard counts are unavailable.'
            : '',
        )
        setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [modules, permissions, attempt])

  const values = Object.values(stats)
  const total =
    values.length === 0 || values.some((value) => value === null)
      ? null
      : values.reduce((sum, value) => sum + value, 0)
  return { stats, total, loading, error, retry }
}
