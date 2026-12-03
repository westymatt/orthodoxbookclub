import { describe, expect, it } from 'vitest'
import { addDays, calendarGrid, dailyTotals, heatLevel, streak, weekMinutes, weekStart } from './stats'

// 2026-12-02 is a Wednesday.
const ON = '2026-12-02'

describe('stats', () => {
  it('does date arithmetic across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(weekStart(ON)).toBe('2026-11-29')
    expect(weekStart('2026-11-29')).toBe('2026-11-29')
  })

  it('totals minutes and finished readings by day', () => {
    const days = dailyTotals({ [ON]: 600 }, { 'w/a': new Date(2026, 11, 2, 9).toISOString() })
    expect(days.get(ON)).toEqual({ date: ON, minutes: 10, finished: 1 })
  })

  it('counts a streak, keeping it alive until a whole day is missed', () => {
    const days = dailyTotals({ '2026-11-29': 300, '2026-11-30': 300, '2026-12-01': 300 }, {})
    expect(streak(days, ON)).toBe(3) // nothing yet today, but yesterday counts
    expect(streak(days, '2026-12-03')).toBe(0)
    expect(streak(dailyTotals({ '2026-12-01': 30 }, {}), ON)).toBe(0) // under a minute is not reading
  })

  it('sums the current week from Sunday', () => {
    const days = dailyTotals({ '2026-11-28': 6000, '2026-11-29': 600, [ON]: 1200 }, {})
    expect(weekMinutes(days, ON)).toBe(30)
  })

  it('lays out whole weeks, with future days empty', () => {
    const grid = calendarGrid(new Map(), 4, ON)
    expect(grid).toHaveLength(4)
    expect(grid[3][0]?.date).toBe('2026-11-29')
    expect(grid[3][3]?.date).toBe(ON)
    expect(grid[3][4]).toBeNull()
    expect(grid[0][0]?.date).toBe('2026-11-08')
  })
  it('shades days by minutes read', () => {
    const d = (minutes: number, finished = 0) => ({ date: ON, minutes, finished })
    expect([null, d(0), d(0.5), d(0, 1), d(5), d(10), d(25), d(60)].map(heatLevel)).toEqual([0, 0, 0, 1, 1, 2, 3, 4])
  })
})
