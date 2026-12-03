import { describe, expect, it } from 'vitest'
import { inviteUrl, nextWeekday, parseStart } from './invite'

describe('invite', () => {
  it('accepts only real calendar dates', () => {
    expect(parseStart('2026-12-07')).toBe('2026-12-07')
    expect(parseStart('2028-02-29')).toBe('2028-02-29')
    expect(parseStart('2026-02-30')).toBeUndefined()
    expect(parseStart('2026-13-01')).toBeUndefined()
    expect(parseStart('7/12/2026')).toBeUndefined()
    expect(parseStart(null)).toBeUndefined()
  })

  it('builds a link from the page address, dropping any current hash', () => {
    expect(inviteUrl('https://orthodoxbookclub.org/', 'essentials', '2026-12-07')).toBe(
      'https://orthodoxbookclub.org/#/lists/essentials?start=2026-12-07',
    )
    expect(inviteUrl('https://example.org/sub/#/together', 'a b', '2026-12-07')).toBe(
      'https://example.org/sub/#/lists/a%20b?start=2026-12-07',
    )
  })

  it('finds the next weekday on or after a date', () => {
    // 2026-12-02 is a Wednesday.
    expect(nextWeekday('2026-12-02', 0)).toBe('2026-12-06')
    expect(nextWeekday('2026-12-02', 3)).toBe('2026-12-02')
    expect(nextWeekday('2026-12-31', 5)).toBe('2027-01-01')
  })
})
