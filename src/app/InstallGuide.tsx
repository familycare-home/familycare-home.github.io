import { useEffect, useState } from 'react'
import { getMeta, setMeta } from '../store/db'

export function InstallGuide() {
  const [visible, setVisible] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    void getMeta<boolean>('installGuideDismissed')
      .then((dismissed) => {
        if (active) setVisible(dismissed !== true)
      })
      .catch(() => {
        if (active) {
          setVisible(true)
          setMessage('The install guide preference could not be loaded; dismissing may show it again next time.')
        }
      })
    return () => { active = false }
  }, [])

  async function dismiss() {
    try {
      await setMeta('installGuideDismissed', true)
      setVisible(false)
      setMessage('')
    } catch {
      setVisible(false)
      setMessage('Dismissed for now, but this preference could not be saved.')
    }
  }

  return (
    <>
      {visible && (
        <aside aria-labelledby="install-guide-title" className="mb-4 rounded-xl border border-border bg-surface p-4">
          <div className="flex items-start gap-3">
            <details className="min-w-0 flex-1">
              <summary className="min-h-touch cursor-pointer py-2 text-base font-semibold sm:text-lg">
                <span id="install-guide-title" role="heading" aria-level={2}>Install FamilyCare</span>
              </summary>
              <div className="space-y-3">
                <p className="text-sm">Install it on a personal, protected device. Keep your device locked and lock FamilyCare when you finish.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <section aria-labelledby="iphone-install">
                    <h3 id="iphone-install" className="font-medium">iPhone or iPad</h3>
                    <p className="text-sm">Open FamilyCare in Safari, tap Share, choose Add to Home Screen, then tap Add.</p>
                  </section>
                  <section aria-labelledby="android-install">
                    <h3 id="android-install" className="font-medium">Android</h3>
                    <p className="text-sm">Open FamilyCare in Chrome, open the menu, choose Install app or Add to Home screen, then confirm.</p>
                  </section>
                </div>
              </div>
            </details>
            <button type="button" aria-label="Dismiss install guide" className="min-h-touch shrink-0 rounded-lg border border-border px-2 py-2 text-sm" onClick={() => void dismiss()}>
              Dismiss
            </button>
          </div>
        </aside>
      )}
      {message && <p role="status" className="mb-3 text-sm text-muted">{message}</p>}
    </>
  )
}
