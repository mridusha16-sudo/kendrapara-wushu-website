export default function AdminPagination({ page, total, onPageChange }) {
  if (total <= 20) return null

  return (
    <div className="admin-pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Previous
      </button>
      <span>Page {page}</span>
      <button
        type="button"
        disabled={page * 20 >= total}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </button>
    </div>
  )
}
