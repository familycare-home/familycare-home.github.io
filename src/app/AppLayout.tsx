import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { getMeta, setMeta } from '../store/db'
import { InstallGuide } from './InstallGuide'

const navItems = [
  { to: '/home', label: 'Home' },
  { to: '/records', label: 'Records' },
  { to: '/add', label: 'Add', primary: true },
  { to: '/insurance', label: 'Insurance' },
  { to: '/more', label: 'More' },
]

function toggleTheme() {
  const root = document.documentElement
  const nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  root.dataset.theme = nextTheme
}

export function AppLayout({ onLocked, canEdit = true, syncStatus, onSync }: {
  onLocked?: () => void
  canEdit?: boolean
  syncStatus?: string
  onSync?: () => void
}) {
  const [largeText, setLargeText] = useState(false)
  const [preferenceMessage, setPreferenceMessage] = useState('')
  const pullStart = useRef<{ x: number; y: number } | null>(null)
  const location = useLocation()
  const visibleNavItems = navItems.filter((item) => canEdit || item.to !== '/add')
  const navColumns = canEdit ? 'grid-cols-5' : 'grid-cols-4'

  function onTouchStart(event: React.TouchEvent<HTMLElement>) {
    const touch = event.touches[0]
    pullStart.current = onSync && window.scrollY === 0 && touch
      ? { x: touch.clientX, y: touch.clientY }
      : null
  }

  function onTouchEnd(event: React.TouchEvent<HTMLElement>) {
    const start = pullStart.current
    pullStart.current = null
    const touch = event.changedTouches[0]
    if (!start || !touch) return
    const deltaY = touch.clientY - start.y
    const deltaX = touch.clientX - start.x
    if (deltaY >= 80 && deltaY > Math.abs(deltaX)) onSync?.()
  }

  useEffect(() => {
    let active = true
    void getMeta<boolean>('largeTextEnabled')
      .then((enabled) => {
        if (!active) return
        setLargeText(enabled === true)
        document.documentElement.dataset.textSize = enabled === true ? 'large' : 'normal'
      })
      .catch(() => {
        if (active) setPreferenceMessage('Text-size preference could not be loaded.')
      })
    return () => { active = false }
  }, [])

  async function toggleTextSize() {
    const enabled = !largeText
    try {
      await setMeta('largeTextEnabled', enabled)
      setLargeText(enabled)
      document.documentElement.dataset.textSize = enabled ? 'large' : 'normal'
      setPreferenceMessage('')
    } catch {
      setPreferenceMessage('Text-size preference could not be saved.')
    }
  }

  return (
    <div className="min-h-screen bg-off-white text-primary">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-border bg-surface p-6 md:block">
        <div className="mb-8 text-xl font-bold">FamilyCare</div>
        <nav className="space-y-2" aria-label="Main navigation">
          {visibleNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex min-h-touch items-center rounded-lg px-4 py-2 ${
                  isActive ? 'bg-primary text-white' : 'text-primary'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <button
          type="button"
          onClick={toggleTheme}
          className="mt-6 min-h-touch rounded-lg border border-border px-4 py-2 text-primary"
        >
          Toggle theme
        </button>
      </aside>

      <main
        className="min-h-screen px-4 pb-24 pt-6 md:ml-64 md:px-8 md:pb-8"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div className="mx-auto max-w-5xl">
          <InstallGuide />
          {onLocked && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                {syncStatus && <p role="status" aria-live="polite" className="text-sm text-muted">{syncStatus}</p>}
                {onSync && <button type="button" aria-describedby="pull-sync-hint" onClick={onSync} className="min-h-touch rounded-lg border border-border bg-surface px-3 py-2 text-sm">Sync now</button>}
                {onSync && <span id="pull-sync-hint" className="sr-only">On touchscreens, pull down from the top of the screen to sync.</span>}
                <button type="button" aria-pressed={largeText} onClick={() => void toggleTextSize()} className="min-h-touch rounded-lg border border-border bg-surface px-3 py-2 text-sm">
                  {largeText ? 'Use regular text' : 'Use larger text'}
                </button>
              </div>
              <button
                type="button"
                onClick={onLocked}
                className="min-h-touch rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-primary"
              >
                Lock
              </button>
            </div>
          )}
          {preferenceMessage && <p role="status" className="mb-3 text-sm text-muted">{preferenceMessage}</p>}
          <div key={location.key} className="screen-enter">
            <Outlet />
          </div>
        </div>
      </main>

      <nav
        className={`fixed inset-x-0 bottom-0 grid h-[72px] ${navColumns} border-t border-border bg-surface md:hidden`}
        aria-label="Main navigation"
      >
        {visibleNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex min-h-touch flex-col items-center justify-center text-xs ${
                item.primary
                  ? '-mt-5 mx-auto h-14 w-14 rounded-full bg-primary text-white'
                  : isActive
                    ? 'font-bold text-primary'
                    : 'text-muted'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
