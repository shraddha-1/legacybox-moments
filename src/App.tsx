import { useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './components/Layout'
import { ToastProvider } from './components/Toast'
import { AnnouncerProvider } from './hooks/useAnnouncer'
import { Family } from './pages/Family'
import { Library } from './pages/Library'
import { StatesPage } from './pages/StatesPage'
import { TapePage } from './pages/TapePage'
import { IS_FRAME, initialDevice, isRealSmallTouchDevice, type DeviceId } from './preview/device'
import { DeviceFrame } from './preview/DeviceFrame'
import { DeviceSwitcher } from './preview/DeviceSwitcher'
import { StoreProvider } from './state/StoreProvider'

function AppRoutes() {
  return (
    <StoreProvider>
      <AnnouncerProvider>
        <ToastProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Library />} />
              <Route path="tape/:id" element={<TapePage />} />
 
              <Route path="family" element={<Family />} />
              <Route path="states" element={<StatesPage />} />
              <Route path="*" element={<Library />} />
            </Route>
          </Routes>
        </ToastProvider>
      </AnnouncerProvider>
    </StoreProvider>
  )
}

/** Inside the preview iframe: tell the outer page where we are, so its URL stays shareable. */
function RouteReporter() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.parent.postMessage({ type: 'lb-route', path: pathname }, window.location.origin)
  }, [pathname])
  return null
}

/** Full-width mode keeps ?device=full in the address bar while you click around. */
function KeepDeviceInUrl({ device }: { device: DeviceId }) {
  const location = useLocation()
  useEffect(() => {
    const url = new URL(window.location.href)
    if (url.searchParams.get('device') !== device) {
      url.searchParams.set('device', device)
      window.history.replaceState(window.history.state, '', url)
    }
  }, [location, device])
  return null
}

function switchDevice(next: DeviceId) {
  // A reload keeps this simple and consistent: the URL carries the choice, and
  // the family's changes are already saved in localStorage.
  const url = new URL(window.location.href)
  url.searchParams.set('device', next)
  window.location.assign(url)
}

export default function App() {
  const [device] = useState<DeviceId>(initialDevice)
  const showSwitcher = !IS_FRAME && !isRealSmallTouchDevice()

  if (!IS_FRAME && device !== 'full') {
    return (
      <>
        <DeviceFrame device={device} />
        <DeviceSwitcher device={device} onChange={switchDevice} />
      </>
    )
  }
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      {IS_FRAME ? <RouteReporter /> : showSwitcher && <KeepDeviceInUrl device={device} />}
      <AppRoutes />
      {showSwitcher && <DeviceSwitcher device={device} onChange={switchDevice} />}
    </BrowserRouter>
  )
}
