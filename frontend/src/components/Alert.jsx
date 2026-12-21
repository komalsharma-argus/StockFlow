const STYLES = {
  error: 'alert-error',
  success: 'alert-success',
  warning: 'alert-warning',
  info: 'alert-info',
}

export default function Alert({ type = 'info', children, className = '' }) {
  if (!children) return null
  return (
    <div role="alert" className={`alert ${STYLES[type] ?? STYLES.info} ${className}`}>
      <span>{children}</span>
    </div>
  )
}
