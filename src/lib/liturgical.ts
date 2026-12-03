import type { CSSProperties } from 'react'
import type { CoverColor, ReadingList } from '../types'
import { plural } from './format'

/** Liturgical colours: [light, dark] ends of a gradient. */
export const LITURGICAL: Record<CoverColor, [string, string]> = {
  wine: ['#8a2633', '#4a1018'],
  gold: ['#9a7426', '#553c0c'],
  green: ['#2f6b4c', '#143524'],
  blue: ['#2c4f86', '#13254a'],
  purple: ['#5d3474', '#2c1538'],
}

export const liturgicalGradient = (color: CoverColor = 'wine', angle = 135): CSSProperties => {
  const [from, to] = LITURGICAL[color]
  return { background: `linear-gradient(${angle}deg, ${from}, ${to})` }
}

/** "6 weeks", "7 days": the length of a list read at its own pace. */
export function listDuration(list: ReadingList): string {
  const n = list.sections.length
  return list.pace === 'daily' ? plural(n, 'day') : plural(n, 'week')
}
