// The design's icon set (Material Symbols, outlined, light weight).
// Usage: <Icon name="search" size={18} />. The font is loaded in index.html.
export default function Icon({ name, size = 20, className = '' }) {
  return (
    <span className={`material-symbols-outlined ${className}`} style={{ fontSize: size }} aria-hidden="true">
      {name}
    </span>
  )
}
