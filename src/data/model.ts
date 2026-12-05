import { readingMinutes } from '../lib/format'
import type { Father, GlossaryEntry, Prayer, ReadingList, ResolvedReading, Saint, SiteInfo, Work } from '../types'

export interface Library {
  site: SiteInfo
  prayer?: Prayer
  glossary: GlossaryEntry[]
  /** Patron saints for the profile. */
  saints: Saint[]
  fathers: Father[]
  works: Work[]
  readingLists: ReadingList[]
  father(id: string): Father | undefined
  saint(id: string): Saint | undefined
  work(id: string): Work | undefined
  readingList(id: string): ReadingList | undefined
  /** The list's readings joined with their works and chapters, in order. Cached. */
  resolve(list: ReadingList): ResolvedReading[]
  /** Reading lists that include any chapter of the given work. */
  listsContaining(workId: string): ReadingList[]
  /** Total number of chapters across all works. */
  chapterCount: number
}

export const readingKey = (work: string, chapter: string) => `${work}/${chapter}`

/** Join the raw JSON into a queryable library. Pure: no fetching, no React. */
export function buildLibrary(input: {
  site: SiteInfo
  prayer?: Prayer
  glossary?: GlossaryEntry[]
  saints?: Saint[]
  fathers: Father[]
  works: Work[]
  readingLists: ReadingList[]
  onWarning?: (message: string) => void
}): Library {
  const { site, prayer, glossary = [], saints = [], fathers, works, readingLists, onWarning = console.warn } = input
  const fatherById = new Map(fathers.map((f) => [f.id, f]))
  const saintById = new Map(saints.map((s) => [s.id, s]))
  const workById = new Map(works.map((w) => [w.id, w]))
  const listById = new Map(readingLists.map((l) => [l.id, l]))
  const cache = new WeakMap<ReadingList, ResolvedReading[]>()

  function resolve(list: ReadingList): ResolvedReading[] {
    const cached = cache.get(list)
    if (cached) return cached

    const out: ResolvedReading[] = []
    list.sections.forEach((section, sectionIndex) => {
      for (const r of section.readings) {
        const workData = workById.get(r.work)
        const chapterData = workData?.chapters.find((c) => c.id === r.chapter)
        if (!workData || !chapterData) {
          onWarning(`[${list.id}] skipped unknown reading "${r.work}/${r.chapter}"`)
          continue
        }
        const startPage = r.startPage ?? chapterData.startPage
        const endPage = r.endPage ?? chapterData.endPage
        out.push({
          ...r,
          key: readingKey(r.work, r.chapter),
          index: out.length,
          sectionIndex,
          workData,
          chapterData,
          startPage,
          endPage,
          partial: startPage !== chapterData.startPage || endPage !== chapterData.endPage,
          minutes: readingMinutes(endPage - startPage + 1, workData.wordsPerPage),
        })
      }
    })
    cache.set(list, out)
    return out
  }

  return {
    site,
    prayer,
    glossary,
    saints,
    fathers,
    works,
    readingLists,
    father: (id) => fatherById.get(id),
    saint: (id) => saintById.get(id),
    work: (id) => workById.get(id),
    readingList: (id) => listById.get(id),
    resolve,
    listsContaining: (workId) =>
      readingLists.filter((l) => l.sections.some((s) => s.readings.some((r) => r.work === workId))),
    chapterCount: works.reduce((n, w) => n + w.chapters.length, 0),
  }
}
