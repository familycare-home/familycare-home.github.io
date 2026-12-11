export interface SyncScheduler {
  scheduleSave: () => void
  syncNow: () => Promise<void>
  dispose: () => void
}

export function createSyncScheduler(syncNow: () => Promise<void>, delay = 3000): SyncScheduler {
  let timer: ReturnType<typeof setTimeout> | undefined
  let disposed = false

  const scheduleSave = () => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      if (!navigator.onLine || disposed) return
      void syncNow()
    }, delay)
  }
  const onReconnect = () => {
    if (!disposed && navigator.onLine) void syncNow()
  }
  const onVisibility = () => {
    if (!disposed && document.visibilityState === 'visible') void syncNow()
  }

  window.addEventListener('online', onReconnect)
  document.addEventListener('visibilitychange', onVisibility)

  return {
    scheduleSave,
    syncNow,
    dispose: () => {
      disposed = true
      if (timer) clearTimeout(timer)
      window.removeEventListener('online', onReconnect)
      document.removeEventListener('visibilitychange', onVisibility)
    },
  }
}
