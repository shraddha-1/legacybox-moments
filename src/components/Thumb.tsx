import { formatShort } from '../lib/time'
import { imageFor } from '../lib/palette'

/**
 * A stand-in for a video frame: a placeholder photo picked from the id, so each
 * moment looks different. The duration badge has its own dark background.
 */
export function Thumb({
  seed,
  seconds,
  className = '',
  badge,
}: {
  seed: string
  seconds?: number
  className?: string
  badge?: string
}) {
  const text = badge ?? (seconds !== undefined ? formatShort(seconds) : null)
  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-soft ${className.includes('aspect-') ? '' : 'aspect-video'} ${className}`}
      aria-hidden="true"
    >
      <img src={imageFor(seed)} alt="" loading="lazy" className="size-full object-cover" />
      {text && (
        <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-2 py-0.5 text-base font-medium text-white">
          {text}
        </span>
      )}
    </div>
  )
}
