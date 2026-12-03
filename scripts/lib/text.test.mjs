import { describe, expect, it } from 'vitest'
import { continues, pageParagraphs } from './text.mjs'

/** A PDF.js-like text item. */
const item = (str, x, y, height = 12, width = str.length * 5) => ({ str, x, y, height, width, transform: [1, 0, 0, 1, x, y] })

describe('pageParagraphs', () => {
  it('drops running headers, page numbers and footnote markers', () => {
    const paras = pageParagraphs([
      item('On the Incarnation by St. Athanasius', 50, 760, 10),
      item('The word was made flesh', 50, 700),
      item('2', 170, 704, 7),
      item('and dwelt among us.', 50, 686),
      item('12', 300, 40),
    ])
    expect(paras).toEqual([{ kind: 'p', text: 'The word was made flesh and dwelt among us.' }])
  })

  it('splits on section numbers, gaps and block quotes', () => {
    const paras = pageParagraphs([
      item('(3)', 50, 700),
      item('Such are the notions which', 70, 700),
      item('men put forward.', 50, 686),
      item('"A quoted verse', 70, 672),
      item('of Scripture."', 70, 658),
      item('After a gap.', 50, 620),
      item('12. Another section', 50, 606),
    ])
    expect(paras).toEqual([
      { kind: 'p', text: '(3) Such are the notions which men put forward.', section: 3 },
      { kind: 'quote', text: '"A quoted verse of Scripture."' },
      { kind: 'p', text: 'After a gap.' },
      { kind: 'p', text: '12. Another section', section: 12 },
    ])
  })

  it('keeps hyphens at line ends without adding a space', () => {
    const paras = pageParagraphs([item('out of non-', 50, 700), item('existence', 50, 686)])
    expect(paras[0].text).toBe('out of non-existence')
  })

  it('treats "CHAPTER" lines as headings', () => {
    const paras = pageParagraphs([item('CHAPTER XXVII.', 50, 700), item('Body text here.', 50, 686)])
    expect(paras.map((p) => p.kind)).toEqual(['heading', 'p'])
  })
})

describe('continues', () => {
  it('joins a sentence broken across pages', () => {
    expect(continues([{ kind: 'p', text: 'and so he' }], [{ kind: 'p', text: 'went on.' }])).toBe(true)
    expect(continues([{ kind: 'p', text: 'The end.' }], [{ kind: 'p', text: 'New.' }])).toBe(false)
    expect(continues([{ kind: 'p', text: 'and so' }], [{ kind: 'p', text: '(4) New', section: 4 }])).toBe(false)
  })
})
