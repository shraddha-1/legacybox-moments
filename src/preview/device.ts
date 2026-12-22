export type DeviceId = 'ipad-landscape' | 'ipad-portrait' | 'iphone' | 'full'

interface Device {
  id: DeviceId
  label: string
  width: number
  height: number
}

export const DEVICES: Device[] = [
  { id: 'ipad-landscape', label: 'iPad landscape', width: 1194, height: 834 },
  { id: 'ipad-portrait', label: 'iPad portrait', width: 834, height: 1194 },
  { id: 'iphone', label: 'iPhone', width: 393, height: 852 },
  { id: 'full', label: 'Full width', width: 0, height: 0 },
]

const isDeviceId = (v: string | null): v is DeviceId => DEVICES.some((d) => d.id === v)

/** `?frame=1` means "I'm the app inside the preview iframe". Read once: client-side navigation drops the query. */
export const IS_FRAME = new URLSearchParams(window.location.search).get('frame') === '1'

/** A real iPad or phone: touch, and a small screen. There the switcher would just get in the way. */
export function isRealSmallTouchDevice(): boolean {
  return window.matchMedia('(pointer: coarse)').matches && Math.min(window.screen.width, window.screen.height) <= 1100
}

export function initialDevice(): DeviceId {
  const fromUrl = new URLSearchParams(window.location.search).get('device')
  if (isRealSmallTouchDevice()) return 'full'
  if (isDeviceId(fromUrl)) return fromUrl
  return window.innerWidth > 1300 ? 'ipad-landscape' : 'full'
}
