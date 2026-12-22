import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

/**
 * "Moment hidden · Undo". Stays about 6 seconds.
 *  - Never takes focus: it is last in the tab order, so keyboard users can reach
 *    Undo with Tab, but typing is never interrupted.
 *  - The timer pauses while the pointer is over it or focus is inside it, so
 *    nobody loses Undo mid-reach.
 *  - It is not itself a live region; the message is announced separately through
 *    useAnnouncer, so screen readers don't hear it twice.
 */
const TOAST_MS = 6000

interface ToastInput {
  message: string
  onUndo: () => void
}
interface ToastItem extends ToastInput {
  key: number
}

const ToastContext = createContext<(t: ToastInput) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastItem | null>(null)
  const counter = useRef(0)
  const show = useCallback((t: ToastInput) => setToast({ ...t, key: ++counter.current }), [])
  const dismiss = useCallback(() => setToast(null), [])
  const value = useMemo(() => show, [show])

  return (
    <ToastContext value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-4">
        {toast && <ToastView key={toast.key} toast={toast} onDismiss={dismiss} />}
      </div>
    </ToastContext>
  )
}

function ToastView({ toast, onDismiss }: { toast: ToastItem; onDismiss: () => void }) {
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return
    const t = setTimeout(onDismiss, TOAST_MS)
    return () => clearTimeout(t)
  }, [paused, onDismiss])

  return (
    <div
      role="group"
      aria-label="Notification"
      className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-6 rounded-full bg-ink py-2 pl-6 pr-3 text-base text-white shadow-lg motion-safe:animate-fade-in"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span>{toast.message}</span>
      <button
        type="button"
        className="min-h-11 min-w-11 cursor-pointer rounded-full px-4 font-semibold underline underline-offset-4 focus-visible:outline-white"
        onClick={() => {
          toast.onUndo()
          onDismiss()
        }}
      >
        Undo
      </button>
    </div>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  return useContext(ToastContext)
}
