// Numbers for the reading dashboard, from what the browser has recorded:
// seconds read per day (progress.activity) and when each reading was finished (progress.read).
import { daysBetween, today } from './plan'

/** YYYY-MM-DD plus n days. */
export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

/** The Sunday that begins the week containing `date`. */
export function weekStart(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return addDays(date, -new Date(Date.UTC(y, m - 1, d)).getUTCDay())
}

export interface Day {
  date: string
  minutes: number
  /** Readings finished that day */
  finished: number
}

/** Per-day totals, keyed by date. A finished reading's timestamp counts on the reader's local day. */
export function dailyTotals(activity: Record<string, number>, read: Record<string, string>): Map<string, Day> {
  const days = new Map<string, Day>()
  const day = (date: string) => {
    let d = days.get(date)
    if (!d) days.set(date, (d = { date, minutes: 0, finished: 0 }))
    return d
  }
  for (const [date, seconds] of Object.entries(activity)) day(date).minutes += seconds / 60
  for (const at of Object.values(read)) day(today(new Date(at))).finished++
  return days
}

const active = (d?: Day) => Boolean(d && (d.minutes >= 1 || d.finished > 0))

/**
 * Consecutive days with some reading, ending today. A streak is not broken
 * until a whole day passes without reading, so it counts from yesterday if
 * nothing has been read yet today.
 */
export function streak(days: Map<string, Day>, on = today()): number {
  let date = active(days.get(on)) ? on : addDays(on, -1)
  let n = 0
  while (active(days.get(date))) {
    n++
    date = addDays(date, -1)
  }
  return n
}

/** Minutes read from Sunday up to and including `on`. */
export function weekMinutes(days: Map<string, Day>, on = today()): number {
  let total = 0
  for (let date = weekStart(on); daysBetween(date, on) >= 0; date = addDays(date, 1))
    total += days.get(date)?.minutes ?? 0
  return Math.round(total)
}

/** `weeks` columns of 7 days (Sunday first), ending with the week containing `on`. Future days are null. */
export function calendarGrid(days: Map<string, Day>, weeks: number, on = today()): (Day | null)[][] {
  const first = addDays(weekStart(on), -7 * (weeks - 1))
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(first, w * 7 + d)
      return daysBetween(date, on) < 0 ? null : (days.get(date) ?? { date, minutes: 0, finished: 0 })
    }),
  )
}

/** Calendar shade, 0 (no reading) to 4. A finished reading counts even without timed minutes. */
export function heatLevel(day: Day | null): number {
  if (!day || !active(day)) return 0
  const m = day.minutes
  return m >= 40 ? 4 : m >= 20 ? 3 : m >= 10 ? 2 : 1
}

export const HEAT_LEGEND = ['None', 'Under 10 min', '10–19 min', '20–39 min', '40 min or more']
