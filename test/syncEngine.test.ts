import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createSyncScheduler } from '../src/store/syncEngine'

describe('sync engine', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('navigator', { onLine: true })
    vi.stubGlobal('window', {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })
    vi.stubGlobal('document', {
      visibilityState: 'visible',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  test('groups save sync after 3 seconds', async () => {
    const sync = vi.fn(async () => undefined)
    const scheduler = createSyncScheduler(sync, 3000)
    scheduler.scheduleSave()
    vi.advanceTimersByTime(2999)
    expect(sync).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    await vi.runOnlyPendingTimersAsync()
    expect(sync).toHaveBeenCalledOnce()
    scheduler.dispose()
  })

  test('offline save stays queued', () => {
    vi.stubGlobal('navigator', { onLine: false })
    const sync = vi.fn(async () => undefined)
    const scheduler = createSyncScheduler(sync, 3000)
    scheduler.scheduleSave()
    vi.advanceTimersByTime(3000)
    expect(sync).not.toHaveBeenCalled()
    scheduler.dispose()
  })
})
