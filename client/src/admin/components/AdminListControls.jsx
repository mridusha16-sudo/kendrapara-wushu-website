export default function AdminListControls({
  recordSpec,
  query,
  setQuery,
  load,
  filterValue,
  setFilterValue,
  filterOptions,
  sortBy,
  setSortBy,
  sortDirection,
  setSortDirection,
  setPage,
}) {
  function change(setter, value) {
    setPage(1)
    setter(value)
  }

  return (
    <>
      <label className="admin-search">
        Search
        <input
          value={query}
          onChange={(event) => change(setQuery, event.target.value)}
          onKeyDown={(event) => event.key === 'Enter' && load()}
        />
      </label>
      {recordSpec?.filter && (
        <label className="admin-search">
          {recordSpec.filterLabel}
          <select
            value={filterValue}
            onChange={(event) => change(setFilterValue, event.target.value)}
          >
            <option value="">All {recordSpec.filterLabel}</option>
            {filterOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      )}
      {recordSpec && (
        <>
          <label className="admin-search">
            Sort by
            <select
              value={sortBy}
              onChange={(event) => change(setSortBy, event.target.value)}
            >
              {recordSpec.fields
                .filter((field) => field !== 'visible')
                .map((field) => (
                  <option key={field} value={field}>
                    {field.replace(
                      /[A-Z]/g,
                      (char) => ` ${char.toLowerCase()}`,
                    )}
                  </option>
                ))}
            </select>
          </label>
          <label className="admin-search">
            Direction
            <select
              value={sortDirection}
              onChange={(event) => change(setSortDirection, event.target.value)}
            >
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
          </label>
        </>
      )}
    </>
  )
}
