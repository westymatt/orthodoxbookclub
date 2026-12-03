// Turns PDF.js text items into clean paragraphs for the reader's text view and
// for full-text search. Pure functions: no file or PDF access, so they can be tested.
//
// Heuristics, tuned for typical e-text PDFs:
//   - body text is the most common font size; smaller runs (running headers,
//     footnote markers, footnotes) are dropped
//   - lines that are only a number (page numbers) are dropped
//   - a new paragraph starts after a larger-than-usual vertical gap, when the
//     indentation changes (block quotes), or at a section number like "(12)" or "12."
//   - text continues across columns and pages

/** @typedef {{ str: string, width?: number, height: number, transform: number[] }} Item */
/** @typedef {{ kind: 'p' | 'quote' | 'heading', text: string, section?: number }} Paragraph */

// "(12) Text", "(12)Text" or "12. Text"
const SECTION = /^(?:\((\d{1,3})\)\s*|(\d{1,3})\.\s+)\S/
const CHAPTER_HEADING = /^(chapter|book|part)\s+[ivxlc\d]+\.?$/i

/** The most common value, weighted. */
function mode(pairs) {
  const counts = new Map()
  for (const [value, weight] of pairs) counts.set(value, (counts.get(value) ?? 0) + weight)
  let best
  let max = -1
  for (const [v, c] of counts) if (c > max) [best, max] = [v, c]
  return best
}

/** Body font size of a page (or several pages' items), weighted by characters. */
export function bodySize(items) {
  return mode(items.filter((i) => i.str.trim()).map((i) => [Math.round(i.height), i.str.length]))
}

/** Group items (in content order) into lines. */
export function toLines(items, body) {
  const lines = []
  let line = null
  for (const it of items) {
    if (!it.str) continue
    const size = Math.round(it.height)
    if (size < body - 0.5) continue // headers, footnotes, superscripts
    const [x, y] = [it.transform[4], it.transform[5]]
    if (!line || Math.abs(y - line.y) > 2) {
      line = { x, y, size, text: '', end: x }
      lines.push(line)
    } else if (x > line.end + 1 && !/\s$/.test(line.text) && !/^\s/.test(it.str)) {
      // Separate runs with a visible gap between them are separate words.
      line.text += ' '
    }
    line.text += it.str
    line.end = x + (it.width ?? 0)
    line.size = Math.max(line.size, size)
  }
  return lines
    .map(({ end: _end, ...l }) => ({ ...l, text: l.text.replace(/\s+/g, ' ').trim() }))
    .filter((l) => l.text && !/^\d{1,4}$/.test(l.text))
}

/** Left edges of text columns: x positions that start many lines. */
function columnStarts(lines) {
  const counts = new Map()
  for (const l of lines) {
    const x = Math.round(l.x / 4) * 4
    counts.set(x, (counts.get(x) ?? 0) + 1)
  }
  const starts = [...counts].filter(([, n]) => n >= Math.max(3, lines.length * 0.12)).map(([x]) => x)
  return starts.length ? starts.sort((a, b) => a - b) : [Math.min(...lines.map((l) => l.x))]
}

function joinLine(text, next) {
  // Keep hyphens at line ends ("non-" + "existence") but don't add a space.
  return /[A-Za-z]-$/.test(text) ? text + next : `${text} ${next}`
}

/** Build paragraphs from one page's text items. */
export function pageParagraphs(items, body = bodySize(items)) {
  const lines = toLines(items, body)
  if (!lines.length) return []

  const cols = columnStarts(lines)
  const base = (x) => cols.reduce((b, c) => (c <= x + 2 ? c : b), cols[0])
  const gaps = []
  for (let i = 1; i < lines.length; i++) {
    const d = lines[i - 1].y - lines[i].y
    if (d > 0 && d < body * 3) gaps.push(Math.round(d))
  }
  const leading = gaps.length ? mode(gaps.map((g) => [g, 1])) : body * 1.2

  /** @type {Paragraph[]} */
  const paras = []
  let prev = null
  for (const l of lines) {
    const quote = l.x - base(l.x) > 8
    const heading = l.size > body + 1.5 || CHAPTER_HEADING.test(l.text)
    const kind = heading ? 'heading' : quote ? 'quote' : 'p'
    const section = l.text.match(SECTION)
    const gap = prev ? prev.y - l.y : 0
    const newColumn = prev && gap < 0
    const breakHere =
      !prev ||
      heading ||
      prev.kind === 'heading' ||
      kind !== prev.kind ||
      section ||
      (!newColumn && gap > leading * 1.45)

    if (breakHere) {
      const p = { kind, text: l.text }
      if (section && kind !== 'heading') p.section = Number(section[1] ?? section[2])
      paras.push(p)
    } else {
      const p = paras[paras.length - 1]
      p.text = joinLine(p.text, l.text)
    }
    prev = { y: l.y, kind }
  }
  return paras
}

const ENDS_SENTENCE = /[.!?:;'"”’)\]]$/

/**
 * Whether a page's first paragraph continues the previous page's last one
 * (it started mid-sentence and is the same kind of text).
 */
export function continues(prevPage, page) {
  const last = prevPage?.at(-1)
  const first = page[0]
  return Boolean(
    last && first && last.kind === first.kind && first.kind !== 'heading' && !first.section && !ENDS_SENTENCE.test(last.text),
  )
}
