import { useEffect, useState } from 'react'
import { Icon } from './Icon'
import { imageFor } from '../lib/palette'
import { formatTime } from '../lib/time'

/**
 * A stand-in for the video player. The video is never changed by anything the
 * family does: moments are just marks laid over the timeline.
 * Play, ±10 seconds and the time readout work on a fake clock so reviewers can
 * feel the layout; there is no real footage.
 */
interface Props {
  title?: string
  seed: string
  lengthS: number
  /** Where moments start, in seconds, to draw as ticks. */
  ticks?: number[]
}

export function Player({ title, seed, lengthS, ticks = [] }: Props) {
  const [at, setAt] = useState(0)
  const [playing, setPlaying] = useState(false)
  // Reset when the thing being "played" changes (a different moment or tape).
  const [lastKey, setLastKey] = useState(`${seed}:${lengthS}`)
  if (lastKey !== `${seed}:${lengthS}`) {
    setLastKey(`${seed}:${lengthS}`)
    setAt(0)
    setPlaying(false)
  }

  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => setAt((x) => Math.min(lengthS, x + 1)), 1000)
    return () => clearInterval(t)
  }, [playing, lengthS])
  const done = at >= lengthS
  const running = playing && !done

  const pct = lengthS ? (at / lengthS) * 100 : 0
  const seek = (delta: number) => setAt((x) => Math.min(lengthS, Math.max(0, x + delta)))

  return (
    <div
      className="relative aspect-video overflow-hidden rounded-3xl bg-ink text-white"
    >
      <img src={imageFor(seed)} alt="" className="absolute inset-0 size-full object-cover" />
      {/* dark scrim top and bottom keeps white text readable on any photo */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/15 to-black/75" aria-hidden="true" />
      {title && <p className="absolute left-5 top-4 text-xl font-semibold sm:left-8 sm:top-6 sm:text-2xl">{title}</p>}
      <div className="absolute inset-x-4 bottom-3 sm:inset-x-8 sm:bottom-5">
        <div className="flex items-center gap-1 sm:gap-3">
          <PlayerButton label="Back 10 seconds" onClick={() => seek(-10)}>
            <Icon name="replay_10" size={32} />
          </PlayerButton>
          <button
            type="button"
            aria-label={running ? 'Pause' : 'Play'}
            onClick={() => (done ? (setAt(0), setPlaying(true)) : setPlaying(!playing))}
            className="grid size-14 cursor-pointer place-items-center rounded-full bg-white text-ink sm:size-16 focus-visible:outline-white"
          >
            <Icon name={running ? 'pause' : 'play_arrow'} size={36} />
          </button>
          <PlayerButton label="Forward 10 seconds" onClick={() => seek(10)}>
            <Icon name="forward_10" size={32} />
          </PlayerButton>
          <p className="ml-auto text-base font-medium tabular-nums">
            <span className="sr-only">Position </span>
            {formatTime(at)} / {formatTime(lengthS)}
          </p>
        </div>
        {/* Fake scrubber: shows where moments are. Not interactive. */}
        <div
          role="img"
          aria-label={`Timeline. ${ticks.length === 0 ? 'No moments marked.' : `${ticks.length} ${ticks.length === 1 ? 'moment' : 'moments'} marked.`}`}
          className="relative mt-3 h-6"
        >
          <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/40" />
          <div className="absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white" style={{ width: `${pct}%` }} />
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-2 ring-black/30"
              style={{ left: `${(t / lengthS) * 100}%` }}
            />
          ))}
          <span
            className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow"
            style={{ left: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  )
}

function PlayerButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-11 cursor-pointer place-items-center rounded-full focus-visible:outline-white"
    >
      {children}
    </button>
  )
}
