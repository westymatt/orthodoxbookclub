import { useMemo } from 'react'
import { toReadingList, useShelf } from '../lib/shelf'
import type { ReadingList } from '../types'
import { useLibrary } from './context'

/** Every reading list: the reader's own (first) and the curated ones. */
export function useLists() {
  const lib = useLibrary()
  const { lists } = useShelf()
  return useMemo(() => {
    const mine = lists.map(toReadingList)
    const all = [...mine, ...lib.readingLists]
    const byId = new Map(all.map((l) => [l.id, l]))
    return { mine, curated: lib.readingLists, all, get: (id: string): ReadingList | undefined => byId.get(id) }
  }, [lib, lists])
}
