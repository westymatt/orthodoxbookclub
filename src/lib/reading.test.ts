import { describe, expect, it } from 'vitest'
import type { GlossaryEntry, Work, WorkText } from '../types'
import { chapterText } from './chapterText'
import { glossaryMatcher } from './glossary'
import { daysBetween, planStatus } from './plan'
import { highlight, parseQuery, search, snippet } from './search'
import { chapterAt, sectionRange } from './sections'

const work: Work = {
  id: 'w',
  title: 'W',
  author: 'f',
  pdf: 'w.pdf',
  chapters: [
    { id: 'a', label: 'Chapter I', title: 'A', sections: '§§1–2', startPage: 1, endPage: 2 },
    { id: 'b', label: 'Chapter II', title: 'B', sections: '§§3–4', startPage: 2, endPage: 3 },
  ],
}

const text: WorkText = {
  version: 1,
  work: 'w',
  pages: [
    { page: 1, paragraphs: [{ kind: 'heading', text: 'CHAPTER I' }, { kind: 'p', text: '(1) In the beginning was the Word.', section: 1 }] },
    {
      page: 2,
      continues: true,
      paragraphs: [
        { kind: 'p', text: 'and the Word was with God.' },
        { kind: 'p', text: '(2) Antony’s fight.', section: 2 },
        { kind: 'heading', text: 'CHAPTER II' },
        { kind: 'p', text: 'The death of Christ' },
        { kind: 'p', text: '(3) Death was destroyed by death.', section: 3 },
      ],
    },
    { page: 3, paragraphs: [{ kind: 'p', text: '(4) The end.', section: 4 }] },
  ],
}

describe('sections', () => {
  it('parses ranges', () => {
    expect(sectionRange('§§19–25')).toEqual([19, 25])
    expect(sectionRange('§16')).toEqual([16, 16])
    expect(sectionRange('Prologue')).toBeNull()
  })
  it('prefers the section number over the page', () => {
    expect(chapterAt(work, 2, 2)?.id).toBe('a')
    expect(chapterAt(work, 2, 3)?.id).toBe('b')
    expect(chapterAt(work, 3)?.id).toBe('b')
  })
})

describe('chapterText', () => {
  it('stops before the next chapter and its headings', () => {
    const { pages, trimmed } = chapterText(text, work, 'a', 1, 2)
    expect(trimmed).toEqual({ start: true, end: true })
    expect(pages.at(-1)?.paragraphs.map((p) => p.section ?? p.text)).toEqual(['and the Word was with God.', 2])
  })
  it('starts at the chapter heading on a shared page', () => {
    const { pages, trimmed } = chapterText(text, work, 'b', 2, 3)
    expect(trimmed.start).toBe(true)
    expect(pages[0].paragraphs[0].text).toBe('CHAPTER II')
    expect(pages[0].continues).toBe(false)
  })
  it('reports when a boundary cannot be found', () => {
    const broken: Work = { ...work, chapters: work.chapters.map((c) => ({ ...c, sections: undefined })) }
    expect(chapterText(text, broken, 'b', 2, 3).trimmed.start).toBe(false)
  })
})

describe('search', () => {
  it('parses phrases and drops tiny words', () => {
    expect(parseQuery('"the Word" a God')).toEqual(['the word', 'god'])
  })
  it('highlights matches, ignoring case and curly quotes', () => {
    expect(highlight("Antony’s fight", ["antony's"])).toEqual([
      { text: 'Antony’s', match: true },
      { text: ' fight', match: false },
    ])
  })
  it('finds paragraphs with every term and maps them to chapters', () => {
    const hits = search([{ work, text }], 'death destroyed')
    expect(hits).toHaveLength(1)
    expect(hits[0]).toMatchObject({ page: 2, section: 3, chapter: { id: 'b' } })
  })
  it('cuts snippets around the match', () => {
    const long = `${'word '.repeat(100)}needle ${'word '.repeat(100)}`
    const s = snippet(long, ['needle'], 60)
    expect(s.startsWith('…')).toBe(true)
    expect(s).toContain('needle')
    expect(s.length).toBeLessThan(70)
  })
})

describe('reading plans', () => {
  it('counts calendar days', () => {
    expect(daysBetween('2026-03-01', '2026-03-29')).toBe(28)
  })
  it('advances weekly and reports readings behind', () => {
    const s = planStatus({ start: '2026-03-01', on: '2026-03-16', pace: 'weekly', sectionSizes: [1, 2, 1], done: 1 })
    expect(s).toMatchObject({ current: 2, expected: 3, behind: 2, finished: false, label: 'Week 3' })
  })
  it('advances daily and finishes', () => {
    const s = planStatus({ start: '2026-03-01', on: '2026-03-09', pace: 'daily', sectionSizes: [1, 1, 1], done: 3 })
    expect(s).toMatchObject({ current: 2, finished: true, behind: 0 })
  })
})

describe('glossaryMatcher', () => {
  const entries: GlossaryEntry[] = [
    { id: 'word', term: 'Word', aliases: ['Logos'], definition: '' },
    { id: 'trad', term: 'Holy Tradition', aliases: ['tradition'], definition: '' },
  ]
  const match = glossaryMatcher(entries)
  it('links capitalised terms case-sensitively and others in any case', () => {
    const segs = match('every word of the Word and its Tradition')
    expect(segs.filter((s) => s.entry).map((s) => s.text)).toEqual(['Word', 'Tradition'])
  })
  it('links each entry once and prefers longer phrases', () => {
    const segs = match('Holy Tradition and tradition and the Word, the Word')
    expect(segs.filter((s) => s.entry).map((s) => s.text)).toEqual(['Holy Tradition', 'Word'])
    expect(segs.map((s) => s.text).join('')).toBe('Holy Tradition and tradition and the Word, the Word')
  })
})
