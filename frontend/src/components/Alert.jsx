const EDGE = {
  error: 'border-error',
  success: 'border-success',
  warning: 'border-warning',
  info: 'border-base-300',
}

// A plain line of text with a coloured left edge. No icon, no fill colour.
export default function Alert({ type = 'info', children, className = '' }) {
  if (!children) return null
  return (
    <p
      role={type === 'error' ? 'alert' : 'status'}
      className={`border-l-[3px] bg-base-200 px-3 py-2 text-sm ${EDGE[type] ?? EDGE.info} ${className}`}
    >
      {children}
    </p>
  )
}
