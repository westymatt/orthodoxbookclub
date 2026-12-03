/** Resolve a path in public/ against the deployed base URL, encoding each segment. */
export function asset(path: string, base: string = import.meta.env.BASE_URL): string {
  return base + path.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/')
}

export function pageSpan(start: number, end: number): string {
  return start === end ? `p. ${start}` : `pp. ${start}–${end}`
}

/** Words per minute for slow, attentive reading of older translations. */
export const READING_WPM = 180
const DEFAULT_WORDS_PER_PAGE = 450

/** Estimated minutes to read a page range, rounded to a friendly value (min. 5). */
export function readingMinutes(pages: number, wordsPerPage = DEFAULT_WORDS_PER_PAGE): number {
  const minutes = (pages * wordsPerPage) / READING_WPM
  return Math.max(5, Math.round(minutes / 5) * 5)
}

export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `${h} h ${m} min` : `${h} h`
}

export function plural(n: number, word: string, pluralWord = `${word}s`): string {
  return `${n} ${n === 1 ? word : pluralWord}`
}

/** Route to read a chapter, optionally within a reading list. */
export function readerHref(r: { work: string; chapter: string }, listId?: string): string {
  return `/read/${encodeURIComponent(r.work)}/${encodeURIComponent(r.chapter)}${
    listId ? `?list=${encodeURIComponent(listId)}` : ''
  }`
}

/** The first section number of a chapter, e.g. "§§16–20" -> "§16". */
export function firstSection(sections: string | undefined, fallback: string): string {
  const m = sections?.match(/\d+/)
  return m ? `§${m[0]}` : `“${fallback}”`
}

/** Offer a text file for download. */
export function downloadText(filename: string, text: string, type = 'text/markdown') {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

/** "Monday, December 7" from a YYYY-MM-DD date, in the reader's locale. */
export function longDate(date: string, withWeekday = true): string {
  return new Date(`${date}T00:00`).toLocaleDateString(undefined, {
    ...(withWeekday && { weekday: 'long' }),
    month: 'long',
    day: 'numeric',
  })
}

/** "Dec 7" from an ISO timestamp or YYYY-MM-DD date. */
export function shortDate(date: string): string {
  return new Date(date.length === 10 ? `${date}T00:00` : date).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}
