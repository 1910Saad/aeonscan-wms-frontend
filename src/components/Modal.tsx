import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'

interface ModalProps {
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
  size?: 'medium' | 'large'
}

export function Modal({
  title,
  description,
  onClose,
  children,
  size = 'medium',
}: ModalProps) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        aria-describedby={description ? 'dialog-description' : undefined}
        aria-modal="true"
        className={`w-full ${size === 'large' ? 'max-w-2xl' : 'max-w-lg'} overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl shadow-black/50`}
        role="dialog"
        aria-labelledby="dialog-title"
      >
        <header className="flex items-start justify-between border-b border-slate-800 px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-white" id="dialog-title">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-sm text-slate-400" id="dialog-description">
                {description}
              </p>
            )}
          </div>
          <button
            aria-label="Close dialog"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </header>
        <div className="p-6">{children}</div>
      </section>
    </div>
  )
}
