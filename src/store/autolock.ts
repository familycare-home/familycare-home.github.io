export const AUTO_LOCK_MS = 5 * 60 * 1000

export interface AutoLockTimer {
  recordActivity: () => void
  dispose: () => void
}

export function createAutoLockTimer(onLock: () => void): AutoLockTimer {
  let timeout: ReturnType<typeof setTimeout> | undefined
  let hiddenAt: number | null = null

  const schedule = () => {
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(onLock, AUTO_LOCK_MS)
  }

  const recordActivity = () => {
    if (document.visibilityState === 'visible') schedule()
  }

  const onVisibility = () => {
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now()
      if (timeout) clearTimeout(timeout)
    } else if (hiddenAt !== null) {
      const elapsed = Date.now() - hiddenAt
      hiddenAt = null
      if (elapsed >= AUTO_LOCK_MS) onLock()
      else schedule()
    }
  }

  const events = ['pointerdown', 'pointermove', 'keydown', 'touchstart']
  for (const eventName of events) window.addEventListener(eventName, recordActivity, { passive: true })
  document.addEventListener('visibilitychange', onVisibility)
  schedule()

  return {
    recordActivity,
    dispose: () => {
      if (timeout) clearTimeout(timeout)
      for (const eventName of events) window.removeEventListener(eventName, recordActivity)
      document.removeEventListener('visibilitychange', onVisibility)
    },
  }
}
