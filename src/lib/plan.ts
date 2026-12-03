import type { Pace, ReadingList } from '../types'

export interface PlanStatus {
  /** 0-based index of the section that is due now (clamped to the list). */
  current: number
  /** The plan has run past its last section. */
  finished: boolean
  /** Readings that should be done by now (all sections before the current one). */
  expected: number
  /** How many readings behind the plan (0 when on track or ahead). */
  behind: number
  /** Human label for the unit, e.g. "Week 3" or "Day 5". */
  label: string
}

const DAY = 86_400_000

/** Days between two calendar dates (YYYY-MM-DD), ignoring time zones and DST. */
export function daysBetween(from: string, to: string): number {
  const utc = (d: string) => {
    const [y, m, day] = d.split('-').map(Number)
    return Date.UTC(y, m - 1, day)
  }
  return Math.floor((utc(to) - utc(from)) / DAY)
}

export function today(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/**
 * Where a reader should be in a list, given the day they started.
 * Each section of the list is one unit: a week, or a day.
 */
export function planStatus(input: {
  start: string
  on: string
  pace: Pace
  /** Number of readings in each section, in order. */
  sectionSizes: number[]
  /** Readings finished in this list. */
  done: number
}): PlanStatus {
  const { start, on, pace, sectionSizes, done } = input
  const days = Math.max(0, daysBetween(start, on))
  const unit = pace === 'daily' ? days : Math.floor(days / 7)
  const finished = unit >= sectionSizes.length
  const current = Math.min(unit, sectionSizes.length - 1)
  const expected = sectionSizes.slice(0, finished ? sectionSizes.length : current).reduce((a, b) => a + b, 0)
  return {
    current,
    finished,
    expected,
    behind: Math.max(0, expected - done),
    label: `${pace === 'daily' ? 'Day' : 'Week'} ${current + 1}`,
  }
}

/** planStatus for a reading list followed from `start`, with `done` of its readings finished. */
export function listPlanStatus(list: ReadingList, start: string, done: number, on = today()): PlanStatus {
  return planStatus({
    start,
    on,
    pace: list.pace ?? 'weekly',
    sectionSizes: list.sections.map((s) => s.readings.length),
    done,
  })
}
