import { useMemo } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { useLibrary } from '../../data/context'
import { useLists } from '../../data/lists'
import { readingKey } from '../../data/model'
import { readerHref, readingMinutes } from '../../lib/format'
import type { Chapter, ReadingList, ResolvedReading, Work } from '../../types'

export interface Stop {
  chapter: Chapter
  href: string
}

export interface ReadingContext {
  key: string
  work: Work
  chapter: Chapter
  /** The chapters on either side in the work (for "start/stop at" hints). */
  before?: Chapter
  after?: Chapter
  /** Set when reading from a list. */
  list?: ReadingList
  reading?: ResolvedReading
  startPage: number
  endPage: number
  minutes: number
  prev?: Stop
  next?: Stop
  position: string
}

/**
 * Works out what is being read from the URL. Inside a list (?list=id),
 * previous/next follow the list; otherwise they follow the work's chapters.
 */
export function useReadingContext(): ReadingContext | null {
  const { workId = '', chapterId = '' } = useParams()
  const [search] = useSearchParams()
  const listId = search.get('list')
  const lib = useLibrary()
  const lists = useLists()

  return useMemo(() => {
    const work = lib.work(workId)
    const index = work?.chapters.findIndex((c) => c.id === chapterId) ?? -1
    if (!work || index < 0) return null
    const chapter = work.chapters[index]

    const base = {
      key: readingKey(work.id, chapter.id),
      work,
      chapter,
      before: work.chapters[index - 1],
      after: work.chapters[index + 1],
    }

    const list = listId ? lists.get(listId) : undefined
    const items = list ? lib.resolve(list) : []
    const at = items.findIndex((r) => r.work === work.id && r.chapter === chapter.id)

    if (list && at >= 0) {
      const reading = items[at]
      const stop = (r?: ResolvedReading): Stop | undefined =>
        r && { chapter: r.chapterData, href: readerHref(r, list.id) }
      return {
        ...base,
        list,
        reading,
        startPage: reading.startPage,
        endPage: reading.endPage,
        minutes: reading.minutes,
        prev: stop(items[at - 1]),
        next: stop(items[at + 1]),
        position: `Reading ${at + 1} of ${items.length}`,
      }
    }

    const stop = (c?: Chapter): Stop | undefined =>
      c && { chapter: c, href: readerHref({ work: work.id, chapter: c.id }) }
    return {
      ...base,
      startPage: chapter.startPage,
      endPage: chapter.endPage,
      minutes: readingMinutes(chapter.endPage - chapter.startPage + 1, work.wordsPerPage),
      prev: stop(base.before),
      next: stop(base.after),
      position: `${index + 1} of ${work.chapters.length}`,
    }
  }, [lib, lists, workId, chapterId, listId])
}
