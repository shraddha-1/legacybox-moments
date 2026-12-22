import { useEffect, useRef, useState } from 'react'
import { DEVICES, type DeviceId } from './device'

const PAD = 14 // device outline thickness

/**
 * Review tool, not product: shows the same app in an iframe at a real device
 * size, scaled down with transform to fit the window. The iframe is a true
 * viewport of that width, so the app's responsive layout reacts exactly as it
 * would on the device.
 */
export function DeviceFrame({ device }: { device: DeviceId }) {
  const spec = DEVICES.find((d) => d.id === device)!
  const wrap = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const outerW = spec.width + PAD * 2
  const outerH = spec.height + PAD * 2

  useEffect(() => {
    const fit = () => {
      const box = wrap.current
      if (!box) return
      const availW = box.clientWidth - 32
      const availH = box.clientHeight - 32
      setScale(Math.min(1, availW / outerW, availH / outerH))
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [outerW, outerH])

  // The app inside tells us where it navigated so the address bar of *this* page
  // stays shareable (…/tape/1?device=ipad-landscape).
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== 'lb-route') return
      const url = new URL(window.location.href)
      // the app inside reports its route without the site's base path (e.g. /repo)
      url.pathname = import.meta.env.BASE_URL.replace(/\/$/, '') + String(e.data.path)
      url.search = ''
      url.searchParams.set('device', device)
      window.history.replaceState(null, '', url)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [device])

  const src = `${window.location.pathname}?frame=1`

  return (
    <div ref={wrap} className="fixed inset-0 grid place-items-center overflow-hidden bg-[#e9e7e2] pb-14">
      <div style={{ width: outerW * scale, height: outerH * scale }}>
        <div
          style={{ width: outerW, height: outerH, transform: `scale(${scale})`, transformOrigin: 'top left', padding: PAD }}
          className="rounded-[44px] bg-[#1c1b1a] shadow-2xl"
        >
          <div className="overflow-hidden rounded-[30px] bg-paper">
            <iframe
              key={device}
              title={`Legacybox moments, previewed on ${spec.label}`}
              src={src}
              width={spec.width}
              height={spec.height}
              className="block border-0 bg-paper"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
