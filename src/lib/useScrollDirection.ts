import { useEffect, useState } from 'react'

/**
 * 'down' once the reader has scrolled down past `after` px, 'up' as soon as they scroll back up
 * (or are near the top). Used to tuck sticky chrome away while reading.
 */
export function useScrollDirection(enabled = true, after = 96): 'up' | 'down' {
  const [direction, setDirection] = useState<'up' | 'down'>('up')

  useEffect(() => {
    if (!enabled) return
    let last = scrollY
    let frame = 0
    const update = () => {
      frame = 0
      const y = scrollY
      if (y < after) setDirection('up')
      else if (y - last > 8) setDirection('down')
      else if (last - y > 8) setDirection('up')
      else return
      last = y
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('scroll', onScroll)
    }
  }, [enabled, after])

  return enabled ? direction : 'up'
}
