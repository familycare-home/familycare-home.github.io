export interface SyncScheduler {
  scheduleSave: () => void
  syncNow: () => Promise<void>
  dispose: () => void
}

export function requestSync(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('familycare:record-changed'))
}

export function createSyncScheduler(syncNow: () => Promise<void>, delay = 3000): SyncScheduler {
  let timer: ReturnType<typeof setTimeout> | undefined
  let disposed = false
  let inFlight: Promise<void> | undefined

  const sync = () => {
    if (disposed) return Promise.resolve()
    if (timer) clearTimeout(timer)
    timer = undefined
    if (inFlight) return inFlight
    inFlight = syncNow().finally(() => { inFlight = undefined })
    return inFlight
  }

  const scheduleSave = () => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      if (!navigator.onLine || disposed) return
      void sync()
    }, delay)
  }
  const onSave = () => scheduleSave()
  const onReconnect = () => {
    if (!disposed && navigator.onLine) void sync()
  }
  const onVisibility = () => {
    if (!disposed && document.visibilityState === 'visible') void sync()
  }

  window.addEventListener('online', onReconnect)
  window.addEventListener('familycare:record-changed', onSave)
  document.addEventListener('visibilitychange', onVisibility)

  return {
    scheduleSave,
    syncNow: sync,
    dispose: () => {
      disposed = true
      if (timer) clearTimeout(timer)
      window.removeEventListener('online', onReconnect)
      window.removeEventListener('familycare:record-changed', onSave)
      document.removeEventListener('visibilitychange', onVisibility)
    },
  }
}
