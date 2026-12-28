import { useEffect, useRef } from 'react'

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
      <div className={`modal-box border border-base-300 p-0 ${wide ? 'max-w-2xl' : 'max-w-md'}`}>
        <div className="flex items-baseline justify-between border-b border-base-300 px-6 py-3">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button type="button" className="text-sm underline opacity-70 hover:opacity-100" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="px-6 py-5">{open ? children : null}</div>
      </div>
      <div className="modal-backdrop">
        <button type="button" onClick={onClose}>
          close
        </button>
      </div>
    </dialog>
  )
}
