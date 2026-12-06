import { useEffect } from 'react'

/** Keeps the screen awake while the reader is open and visible (where the browser allows it). */
export function useWakeLock() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | undefined
    let stopped = false
    const acquire = async () => {
      if (document.visibilityState !== 'visible' || lock) return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (stopped) return void next.release()
        lock = next
        next.addEventListener('release', () => (lock = undefined))
      } catch {
        // Denied (low battery, no permission): the screen simply follows the device's own timeout.
      }
    }
    void acquire()
    document.addEventListener('visibilitychange', acquire)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', acquire)
      void lock?.release()
    }
  }, [])
}
