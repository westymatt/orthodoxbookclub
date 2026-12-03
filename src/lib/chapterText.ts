import type { TextPage, TextParagraph, Work, WorkText } from '../types'
import { firstSectionNumber } from './sections'

export interface ChapterText {
  pages: TextPage[]
  /** False when the chapter's start or end could not be located in the text. */
  trimmed: { start: boolean; end: boolean }
}

/** Short paragraphs just before a section are usually its headings. */
const MAX_HEADING_LENGTH = 160
const MAX_HEADING_LINES = 2

type Located = { pageIndex: number; index: number }

function isHeadingLike(p: TextParagraph) {
  return p.kind === 'heading' || (p.kind === 'p' && p.section === undefined && p.text.length <= MAX_HEADING_LENGTH)
}

/** Find the paragraph that starts `section`, then step back over its headings. */
function locate(pages: TextPage[], section: number | undefined): Located | null {
  if (section === undefined) return null
  for (let pi = 0; pi < pages.length; pi++) {
    const index = pages[pi].paragraphs.findIndex((p) => p.section === section)
    if (index < 0) continue
    let at = index
    for (let k = 0; k < MAX_HEADING_LINES && at > 0 && isHeadingLike(pages[pi].paragraphs[at - 1]); k++) at--
    return { pageIndex: pi, index: at }
  }
  return null
}

/**
 * The text of pages [startPage, endPage], trimmed to the chapter where the
 * chapter shares its first or last page with a neighbour. Each side is only
 * trimmed when it uses the chapter's own boundary (not a reading's page override).
 */
export function chapterText(
  text: WorkText,
  work: Work,
  chapterId: string,
  startPage: number,
  endPage: number,
): ChapterText {
  const ci = work.chapters.findIndex((c) => c.id === chapterId)
  const chapter = work.chapters[ci]
  const next = work.chapters[ci + 1]
  let pages = text.pages
    .filter((p) => p.page >= startPage && p.page <= endPage)
    .map((p) => ({ ...p, paragraphs: [...p.paragraphs] }))

  const trimmed = { start: false, end: false }
  if (!chapter || !pages.length) return { pages, trimmed }

  // End first, so that indices for the start stay valid.
  if (endPage === chapter.endPage && next?.startPage === endPage) {
    const at = locate(pages, firstSectionNumber(next))
    if (at && at.pageIndex === pages.length - 1) {
      pages[at.pageIndex].paragraphs.splice(at.index)
      trimmed.end = true
    }
  } else {
    trimmed.end = true
  }

  const sharesStart = ci > 0 && work.chapters[ci - 1].endPage === startPage
  if (startPage === chapter.startPage && sharesStart) {
    const at = locate(pages, firstSectionNumber(chapter))
    if (at && at.pageIndex === 0) {
      pages[0].paragraphs.splice(0, at.index)
      pages[0].continues = false
      trimmed.start = true
    }
  } else {
    trimmed.start = true
  }

  pages = pages.filter((p) => p.paragraphs.length)
  if (pages[0]) pages[0] = { ...pages[0], continues: false }
  return { pages, trimmed }
}
