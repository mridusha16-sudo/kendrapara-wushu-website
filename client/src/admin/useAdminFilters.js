import { useEffect, useState } from 'react'
import { requestJson } from './adminApi.js'

export function useAdminFilters(recordSpec) {
  const [filterValue, setFilterValue] = useState('')
  const [filterOptions, setFilterOptions] = useState([])

  useEffect(() => {
    setFilterValue('')
  }, [recordSpec])

  useEffect(() => {
    if (recordSpec?.filterEndpoint) {
      requestJson(`/api/admin/content/${recordSpec.filterEndpoint}`)
        .then((result) => {
          const options = Array.isArray(result)
            ? result
            : result.items
              ? result.items
              : []
          setFilterOptions(
            options.map((item) => ({
              value: item.id || item._id,
              label: item.title || item.name || item.id || item._id,
            })),
          )
        })
        .catch(() => setFilterOptions([]))
    }
  }, [recordSpec])

  function buildQueryParams({ page, query }) {
    const params = [`page=${page}`]
    if (query) params.push(`q=${encodeURIComponent(query)}`)
    if (recordSpec?.filter && filterValue)
      params.push(`${recordSpec.filter}=${filterValue}`)
    return params.join('&')
  }

  return { filterValue, setFilterValue, filterOptions, buildQueryParams }
}
