import { useEffect } from 'react'
import { today } from '../../lib/plan'
import { addActivity } from '../../lib/progress'

const TICK = 15_000
const IDLE = 120_000

/**
 * Counts time spent reading into today's total (shown on the dashboard).
 * Time counts only while the page is visible and the reader has scrolled,
 * typed or moved the pointer in the last two minutes.
 */
export function useReadingTimer() {
  useEffect(() => {
    let lastSeen = Date.now()
    const seen = () => (lastSeen = Date.now())
    const events = ['scroll', 'keydown', 'pointermove', 'touchstart'] as const
    events.forEach((e) => addEventListener(e, seen, { passive: true }))
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - lastSeen < IDLE) addActivity(today(), TICK / 1000)
    }, TICK)
    return () => {
      clearInterval(timer)
      events.forEach((e) => removeEventListener(e, seen))
    }
  }, [])
}
