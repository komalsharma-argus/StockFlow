export default function FormField({ label, htmlFor, error, hint, children }) {
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={htmlFor} className="block text-sm font-medium">
          {label}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-xs opacity-60">{hint}</p>}
      {error && <p className="text-sm text-error">{error}</p>}
    </div>
  )
}
