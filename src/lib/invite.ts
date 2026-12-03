/*
 * Group invitations. A book club follows one reading list on a shared plan:
 * the invite is just the list's address with the plan's start date,
 *   https://orthodoxbookclub.org/#/lists/essentials?start=2026-12-07
 * so whoever opens it can join the same plan and see the same week.
 * Nothing is stored anywhere but in each reader's own browser.
 */

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** A valid YYYY-MM-DD calendar date, or undefined. */
export function parseStart(value: string | null | undefined): string | undefined {
  if (!value || !DATE.test(value)) return undefined
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? value : undefined
}

/** The invite link for a list. `page` is the site's address without the hash, e.g. location.href.split('#')[0]. */
export function inviteUrl(page: string, listId: string, start: string): string {
  return `${page.split('#')[0]}#/lists/${encodeURIComponent(listId)}?start=${start}`
}

/** "Monday, December 7", from a YYYY-MM-DD date, in the reader's locale. */
export function longDate(date: string, withWeekday = true): string {
  return new Date(`${date}T00:00`).toLocaleDateString(undefined, {
    ...(withWeekday && { weekday: 'long' }),
    month: 'long',
    day: 'numeric',
  })
}

/** The next given weekday (0 = Sunday) on or after a date, as YYYY-MM-DD. */
export function nextWeekday(from: string, weekday: number): string {
  const [y, m, d] = from.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  date.setUTCDate(date.getUTCDate() + ((weekday - date.getUTCDay() + 7) % 7))
  return date.toISOString().slice(0, 10)
}
