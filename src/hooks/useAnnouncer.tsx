import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'

/**
 * One shared polite live region for the whole app. Components call
 * `announce("Opening presents hidden. Undo available.")`; screen readers say it
 * without moving focus. One region (not one per card) keeps announcements from
 * being dropped or doubled when a card re-renders.
 */
type Announce = (message: string) => void

const AnnouncerContext = createContext<Announce>(() => {})

export function AnnouncerProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const announce = useCallback<Announce>((next) => {
    // Clear first so repeating the same sentence is still announced.
    setMessage('')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setMessage(next), 50)
  }, [])

  const value = useMemo(() => announce, [announce])
  return (
    <AnnouncerContext value={value}>
      {children}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {message}
      </div>
    </AnnouncerContext>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAnnouncer(): Announce {
  return useContext(AnnouncerContext)
}
