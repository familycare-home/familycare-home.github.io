import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { AUTO_LOCK_MS, createAutoLockTimer } from '../src/store/autolock'

describe('auto-lock', () => {
  beforeEach(() => {
    vi.useFakeTimers()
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

  test('locks after five minutes idle', () => {
    const onLock = vi.fn()
    const timer = createAutoLockTimer(onLock)
    vi.advanceTimersByTime(AUTO_LOCK_MS - 1)
    expect(onLock).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(onLock).toHaveBeenCalledOnce()
    timer.dispose()
  })

  test('activity restarts the idle timer', () => {
    const onLock = vi.fn()
    const timer = createAutoLockTimer(onLock)
    vi.advanceTimersByTime(AUTO_LOCK_MS / 2)
    timer.recordActivity()
    vi.advanceTimersByTime(AUTO_LOCK_MS / 2)
    expect(onLock).not.toHaveBeenCalled()
    vi.advanceTimersByTime(AUTO_LOCK_MS / 2)
    expect(onLock).toHaveBeenCalledOnce()
    timer.dispose()
  })
})
