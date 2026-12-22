/**
 * One consistent set of placeholder photos (public/placeholders, see CREDITS.md):
 * muted, natural light, no text. Every tape and every known moment has its own
 * picture, so the library tile, the player and the moment thumbnails agree.
 * Anything else (a moment the family adds) gets one picked from its id so it
 * still keeps the same picture every time.
 */
const THEMED: Record<string, number> = {
  'tape-1': 1021, '1:0': 1037, '1:1': 1062, '1:2': 1050,
  'tape-2': 100,
  'tape-3': 1001, '3:0': 12, '3:1': 1057, '3:2': 100, '3:3': 1041,
  'tape-4': 1055,
  'tape-5': 1033,
  'tape-6': 1012, '6:0': 102, '6:1': 1077,
  'tape-7': 73, '7:0': 1058,
  'tape-8': 82, '8:0': 77, '8:1': 1066, '8:2': 106,
  'tape-9': 108, '9:0': 1069, '9:1': 1038,
  'tape-10': 1005, '10:0': 1014, '10:1': 1006,
  'tape-11': 1036,
  'tape-12': 111, '12:0': 1060, '12:1': 1080,
}
const FALLBACK = [1015, 1018, 1039, 1043, 1044, 1051, 1011, 1074]

function hash(s: string) {
  let h = 0
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h
}

export function imageFor(seed: string): string {
  const id = THEMED[seed] ?? FALLBACK[hash(seed) % FALLBACK.length]
  return `${import.meta.env.BASE_URL}placeholders/i${id}.jpg`
}
