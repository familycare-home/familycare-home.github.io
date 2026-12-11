import { useRegisterSW } from 'virtual:pwa-register/react'

export function PwaUpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
  })

  if (!needRefresh && !offlineReady) return null

  return (
    <aside className="fixed inset-x-3 bottom-20 z-50 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 shadow-lg md:bottom-4" aria-live="polite">
      <p role="status" className="text-sm">
        {needRefresh ? 'A new FamilyCare version is ready.' : 'FamilyCare is ready to work offline.'}
      </p>
      <div className="flex shrink-0 gap-2">
        {needRefresh && (
          <button type="button" className="min-h-touch rounded-lg bg-primary px-3 py-2 text-sm text-white" onClick={() => void updateServiceWorker(true)}>
            Reload
          </button>
        )}
        <button
          type="button"
          className="min-h-touch rounded-lg border border-border px-3 py-2 text-sm"
          onClick={() => {
            setNeedRefresh(false)
            setOfflineReady(false)
          }}
        >
          Dismiss
        </button>
      </div>
    </aside>
  )
}
