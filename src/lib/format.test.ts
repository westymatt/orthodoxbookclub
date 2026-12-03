import { describe, expect, it } from 'vitest'
import { asset, firstSection, formatMinutes, pageSpan, plural, readerHref, readingMinutes } from './format'

describe('format helpers', () => {
  it('encodes asset paths segment by segment', () => {
    expect(asset('pdfs/Life of St Anthony.pdf', './')).toBe('./pdfs/Life%20of%20St%20Anthony.pdf')
    expect(asset('/data/library.json', '/site/')).toBe('/site/data/library.json')
  })

  it('formats page spans', () => {
    expect(pageSpan(4, 4)).toBe('p. 4')
    expect(pageSpan(4, 9)).toBe('pp. 4–9')
  })

  it('rounds reading time to five minutes, at least five', () => {
    expect(readingMinutes(1, 100)).toBe(5)
    expect(readingMinutes(4, 450)).toBe(10)
    expect(readingMinutes(10, 570)).toBe(30)
  })

  it('formats durations', () => {
    expect(formatMinutes(45)).toBe('45 min')
    expect(formatMinutes(60)).toBe('1 h')
    expect(formatMinutes(95)).toBe('1 h 35 min')
  })

  it('pluralizes', () => {
    expect(plural(1, 'reading')).toBe('1 reading')
    expect(plural(3, 'reading')).toBe('3 readings')
  })

  it('builds reader links', () => {
    expect(readerHref({ work: 'w', chapter: '16-20' })).toBe('/read/w/16-20')
    expect(readerHref({ work: 'w', chapter: '1' }, 'essentials')).toBe('/read/w/1?list=essentials')
  })

  it('finds the first section number', () => {
    expect(firstSection('§§16–20', 'x')).toBe('§16')
    expect(firstSection(undefined, 'Prologue')).toBe('“Prologue”')
  })
})
