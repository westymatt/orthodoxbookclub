import { describe, expect, it, vi } from 'vitest'
import type { ReadingList, Work } from '../types'
import { buildLibrary, readingKey } from './model'

const work: Work = {
  id: 'w',
  title: 'A Work',
  author: 'f',
  pdf: 'pdfs/w.pdf',
  wordsPerPage: 360,
  chapters: [
    { id: '1', label: 'Chapter I', title: 'One', startPage: 3, endPage: 6 },
    { id: '2', label: 'Chapter II', title: 'Two', startPage: 6, endPage: 9 },
  ],
}

const list: ReadingList = {
  id: 'l',
  title: 'List',
  sections: [
    { title: 'A', readings: [{ work: 'w', chapter: '1' }, { work: 'missing', chapter: '1' }] },
    { title: 'B', readings: [{ work: 'w', chapter: '2', startPage: 7, endPage: 8 }] },
  ],
}

function make() {
  const onWarning = vi.fn()
  const lib = buildLibrary({
    site: { title: 'T', tagline: '', description: '' },
    fathers: [{ id: 'f', name: 'St. F' }],
    works: [work],
    readingLists: [list],
    onWarning,
  })
  return { lib, onWarning }
}

describe('buildLibrary', () => {
  it('looks up by id', () => {
    const { lib } = make()
    expect(lib.father('f')?.name).toBe('St. F')
    expect(lib.work('w')).toBe(work)
    expect(lib.readingList('l')).toBe(list)
    expect(lib.work('nope')).toBeUndefined()
  })

  it('resolves readings in order across sections, skipping unknown ones', () => {
    const { lib, onWarning } = make()
    const r = lib.resolve(list)
    expect(r.map((x) => [x.key, x.index, x.sectionIndex])).toEqual([
      ['w/1', 0, 0],
      ['w/2', 1, 1],
    ])
    expect(onWarning).toHaveBeenCalledOnce()
  })

  it('applies page overrides and flags partial readings', () => {
    const [full, part] = make().lib.resolve(list)
    expect([full.startPage, full.endPage, full.partial]).toEqual([3, 6, false])
    expect([part.startPage, part.endPage, part.partial]).toEqual([7, 8, true])
  })

  it('estimates minutes from words per page', () => {
    const [full] = make().lib.resolve(list)
    // 4 pages × 360 words ÷ 180 wpm = 8 min, rounded to 10
    expect(full.minutes).toBe(10)
  })

  it('caches resolved lists', () => {
    const { lib } = make()
    expect(lib.resolve(list)).toBe(lib.resolve(list))
  })

  it('finds the lists that use a work', () => {
    expect(make().lib.listsContaining('w')).toEqual([list])
    expect(make().lib.listsContaining('x')).toEqual([])
  })
})

describe('readingKey', () => {
  it('joins work and chapter', () => expect(readingKey('a', 'b')).toBe('a/b'))
})
