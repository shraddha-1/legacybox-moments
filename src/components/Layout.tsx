import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect, useRef } from 'react'
import { Icon, type IconName } from './Icon'

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Library', icon: 'video_library' },
  { to: '/family', label: 'Family', icon: 'group' },
  { to: '/states', label: 'Card states', icon: 'visibility' },
]

export function Layout() {
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  const first = useRef(true)

  // On a page change, move focus to the page's main area so keyboard and
  // screen-reader users start at the top of the new page, not on a dead link.
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    main.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }, [pathname])

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-5 focus:py-3 focus:font-semibold"
      >
        Skip to main content
      </a>
      <nav
        aria-label="Main"
        className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line p-3 md:sticky md:top-0 md:h-screen md:w-44 md:self-start md:overflow-y-auto lg:w-60 md:flex-col md:items-stretch md:border-r md:border-b-0 md:p-3 lg:p-5"
      >
        <p className="flex items-center gap-3 px-3 text-xl font-bold md:mb-4 md:pt-1 lg:px-4">
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" className="size-8 rounded-lg" />
          Legacybox
        </p>
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex min-h-12 items-center gap-3 rounded-full px-4 text-lg font-medium lg:px-5 ${isActive ? 'bg-soft text-ink' : 'text-muted hover:bg-soft'}`
            }
          >
            <Icon name={item.icon} size={26} />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <main id="main" ref={main} tabIndex={-1} className="min-w-0 flex-1 px-4 pt-6 pb-32 outline-none sm:px-8 md:px-8 lg:px-12">
        <Outlet />
      </main>
    </div>
  )
}
