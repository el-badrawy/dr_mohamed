const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  confirmed: 'bg-sky-50 text-sky-800 border-sky-200',
  completed: 'bg-teal-50 text-teal-800 border-teal-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
}

export default function StatusBadge({ status, labels }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200'
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      {labels?.[status] || status}
    </span>
  )
}
