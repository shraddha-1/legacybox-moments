import { Icon, type IconName } from '../components/Icon'
import { DEVICES, type DeviceId } from './device'

// In this icon set `tablet` is already landscape and `tablet_android` is portrait.
const ICONS: Record<DeviceId, { name: IconName; className?: string }> = {
  'ipad-landscape': { name: 'tablet' },
  'ipad-portrait': { name: 'tablet_android' },
  iphone: { name: 'smartphone' },
  full: { name: 'desktop_windows' },
}

/** Small, quiet, bottom-right. Labelled "Preview" so it's clearly not part of the product. */
export function DeviceSwitcher({ device, onChange }: { device: DeviceId; onChange: (d: DeviceId) => void }) {
  return (
    <div
      role="group"
      aria-label="Preview"
      className="fixed right-4 bottom-4 z-50 flex items-center gap-1 rounded-full border border-line bg-white/95 p-1 pl-4 text-base text-muted shadow-sm"
    >
      <span aria-hidden="true" className="pr-1">
        Preview
      </span>
      {DEVICES.map((d) => {
        const icon = ICONS[d.id]
        const pressed = d.id === device
        return (
          <div key={d.id} className="group relative">
            <button
              type="button"
              aria-label={d.id === 'full' ? 'Preview at full width' : `Preview as ${d.label}`}
              aria-pressed={pressed}
              onClick={() => onChange(d.id)}
              className={`grid size-11 cursor-pointer place-items-center rounded-full ${pressed ? 'bg-ink text-white' : 'text-muted hover:bg-soft'}`}
            >
              <Icon name={icon.name} size={24} className={icon.className} />
            </button>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-full mb-2 hidden rounded-lg bg-ink px-3 py-1 text-base whitespace-nowrap text-white group-focus-within:block group-hover:block"
            >
              {d.label}
            </span>
          </div>
        )
      })}
    </div>
  )
}
