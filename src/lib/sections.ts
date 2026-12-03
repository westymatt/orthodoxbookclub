import type { Chapter, Work } from '../types'

/** "§§19–25" → [19, 25]; "§16" → [16, 16]; anything else → null. */
export function sectionRange(sections: string | undefined): [number, number] | null {
  const nums = sections?.match(/\d+/g)?.map(Number)
  if (!nums?.length) return null
  return [nums[0], nums[nums.length - 1]]
}

export function firstSectionNumber(chapter: Chapter | undefined): number | undefined {
  return sectionRange(chapter?.sections)?.[0]
}

/**
 * Which chapter a place in the text belongs to. The section number decides when
 * known (pages are often shared by two chapters); otherwise the page does.
 */
export function chapterAt(work: Work, page: number, section?: number): Chapter | undefined {
  if (section !== undefined) {
    const bySection = work.chapters.find((c) => {
      const r = sectionRange(c.sections)
      return r && section >= r[0] && section <= r[1]
    })
    if (bySection) return bySection
  }
  return work.chapters.find((c) => page >= c.startPage && page <= c.endPage)
}
