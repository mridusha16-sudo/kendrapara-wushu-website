import './DemoDataBadge.css'

export default function DemoDataBadge({ label }) {
  return (
    <div className="demo-data-badge" role="status">
      {label}
    </div>
  )
}
