import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createSyncScheduler, requestSync } from '../src/store/syncEngine'

describe('sync engine', () => {
  const listeners = new Map<string, EventListener>()
  beforeEach(() => {
    vi.useFakeTimers()
    listeners.clear()
    vi.stubGlobal('navigator', { onLine: true })
    vi.stubGlobal('window', {
      addEventListener: vi.fn((type: string, listener: EventListener) => listeners.set(type, listener)),
      removeEventListener: vi.fn((type: string) => listeners.delete(type)),
      dispatchEvent: vi.fn((event: Event) => {
        listeners.get(event.type)?.(event)
        return true
      }),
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

  test('record changes are grouped and reconnect triggers queued sync', async () => {
    const sync = vi.fn(async () => undefined)
    const scheduler = createSyncScheduler(sync, 3000)
    requestSync()
    vi.advanceTimersByTime(2999)
    expect(sync).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    await vi.runOnlyPendingTimersAsync()
    expect(sync).toHaveBeenCalledOnce()

    vi.stubGlobal('navigator', { onLine: false })
    listeners.get('online')?.(new Event('online'))
    expect(sync).toHaveBeenCalledOnce()
    vi.stubGlobal('navigator', { onLine: true })
    listeners.get('online')?.(new Event('online'))
    await Promise.resolve()
    expect(sync).toHaveBeenCalledTimes(2)
    scheduler.dispose()
  })

  test('manual sync runs immediately', async () => {
    const sync = vi.fn(async () => undefined)
    const scheduler = createSyncScheduler(sync)
    await scheduler.syncNow()
    expect(sync).toHaveBeenCalledOnce()
    scheduler.dispose()
  })
})
