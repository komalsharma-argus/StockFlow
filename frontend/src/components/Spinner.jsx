// Plain words instead of a spinning graphic.
export function Spinner() {
  return <span className="text-sm opacity-60">Loading…</span>
}

export function FullPageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Spinner />
    </div>
  )
}
