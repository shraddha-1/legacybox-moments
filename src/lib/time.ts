/** "1:12:05" → 4325. Also accepts "12:05" (m:ss). Returns null if it isn't a time. */
export function parseTime(input: string): number | null {
  const parts = input.trim().split(':')
  if (parts.length < 2 || parts.length > 3) return null
  if (!parts.every((p) => /^\d{1,2}$/.test(p))) return null
  const nums = parts.map(Number)
  const [h, m, s] = nums.length === 3 ? nums : [0, nums[0], nums[1]]
  if (m > 59 || s > 59) return null
  return h * 3600 + m * 60 + s
}

const pad = (n: number) => String(n).padStart(2, '0')

/** 4325 → "1:12:05" (the same shape the tape data uses). */
export function formatTime(totalSeconds: number): string {
  const t = Math.max(0, Math.round(totalSeconds))
  return `${Math.floor(t / 3600)}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}`
}

/** 38 → "0:38", 125 → "2:05". Used on thumbnails. */
export function formatShort(totalSeconds: number): string {
  const t = Math.max(0, Math.round(totalSeconds))
  return `${Math.floor(t / 60)}:${pad(t % 60)}`
}

/** "1:58:00" → "1 hr 58 min". */
export function formatLong(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.round((totalSeconds % 3600) / 60)
  if (h === 0) return `${m} min`
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`
}
