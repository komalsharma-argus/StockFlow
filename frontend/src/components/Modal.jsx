import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

// Uses the browser's own <dialog>, so focus handling and Escape work for free.
// Children are only mounted while open, so forms start fresh each time.
export default function Modal({ open, onClose, title, children, wide = false }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={ref} className="modal" onClose={onClose}>
      <div className={`modal-box ${wide ? 'max-w-2xl' : ''}`}>
        <button
          type="button"
          className="btn btn-sm btn-circle btn-ghost absolute right-3 top-3"
          onClick={onClose}
          aria-label="Close"
        >
          <X size={16} />
        </button>
        {title && <h3 className="mb-4 pr-8 text-lg font-semibold">{title}</h3>}
        {open ? children : null}
      </div>
      <div className="modal-backdrop">
        <button type="button" onClick={onClose}>
          close
        </button>
      </div>
    </dialog>
  )
}
