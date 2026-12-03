import type { Chapter, Work, WorkText } from '../types'
import { chapterAt } from './sections'

/** Lowercase, strip accents and curly quotes, so "Antony’s" matches "antony's". */
export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .toLowerCase()
}

/** Search terms: quoted phrases stay together; words shorter than 2 letters are ignored. */
export function parseQuery(query: string): string[] {
  const terms: string[] = []
  const re = /"([^"]+)"|(\S+)/g
  for (const m of normalize(query).matchAll(re)) {
    const t = (m[1] ?? m[2]).trim()
    if (t.length >= 2) terms.push(t)
  }
  return [...new Set(terms)]
}

export interface Segment {
  text: string
  match: boolean
}

/** Split text into matching and non-matching runs, for <mark> highlighting. */
export function highlight(text: string, terms: string[]): Segment[] {
  if (!terms.length) return [{ text, match: false }]
  const norm = normalize(text)
  const ranges: [number, number][] = []
  for (const t of terms) {
    for (let i = norm.indexOf(t); i >= 0; i = norm.indexOf(t, i + t.length)) ranges.push([i, i + t.length])
  }
  ranges.sort((a, b) => a[0] - b[0])
  const out: Segment[] = []
  let pos = 0
  for (const [s, e] of ranges) {
    if (e <= pos) continue
    const start = Math.max(s, pos)
    if (start > pos) out.push({ text: text.slice(pos, start), match: false })
    out.push({ text: text.slice(start, e), match: true })
    pos = e
  }
  if (pos < text.length) out.push({ text: text.slice(pos), match: false })
  return out
}

export interface SearchHit {
  work: Work
  chapter?: Chapter
  page: number
  section?: number
  /** A window of text around the first match. */
  snippet: string
  score: number
}

/** Cut a ~`size`-character window around the first match, on word boundaries. */
export function snippet(text: string, terms: string[], size = 220): string {
  const norm = normalize(text)
  const first = Math.min(...terms.map((t) => norm.indexOf(t)).filter((i) => i >= 0))
  if (!Number.isFinite(first) || text.length <= size) return text.length <= size ? text : `${text.slice(0, size)}…`
  let start = Math.max(0, first - Math.floor(size / 3))
  let end = Math.min(text.length, start + size)
  start = start > 0 ? text.indexOf(' ', start) + 1 : 0
  end = end < text.length ? text.lastIndexOf(' ', end) : end
  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`
}

/**
 * Find paragraphs containing every term. Results are ranked by how often the
 * terms occur, then by position in the library.
 */
export function search(texts: { work: Work; text: WorkText }[], query: string, limit = 100): SearchHit[] {
  const terms = parseQuery(query)
  if (!terms.length) return []
  const hits: SearchHit[] = []

  for (const { work, text } of texts) {
    let section: number | undefined
    for (const page of text.pages) {
      for (const p of page.paragraphs) {
        if (p.section !== undefined) section = p.section
        const norm = normalize(p.text)
        if (!terms.every((t) => norm.includes(t))) continue
        const score = terms.reduce((n, t) => n + norm.split(t).length - 1, 0)
        hits.push({
          work,
          chapter: chapterAt(work, page.page, section),
          page: page.page,
          section,
          snippet: snippet(p.text, terms),
          score,
        })
      }
    }
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit)
}
