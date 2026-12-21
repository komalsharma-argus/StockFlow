export function Spinner({ size = 'md' }) {
  return <span className={`loading loading-spinner loading-${size}`} aria-label="Loading" />
}

export function FullPageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Spinner size="lg" />
    </div>
  )
}
