import type { Work, WorkText } from '../types'
import { getJson } from './load'

// Extracted text (public/data/text/<workId>.json, written by scripts/extract-text.mjs)
// is fetched on demand and cached for the session. The cached promise is stable,
// so components can read it with React's use() inside <Suspense>.
const cache = new Map<string, Promise<WorkText | null>>()

/** The work's text, or null when it has not been extracted. */
export function workText(workId: string): Promise<WorkText | null> {
  let p = cache.get(workId)
  if (!p) {
    p = getJson<WorkText>(`text/${workId}.json`).catch(() => null)
    cache.set(workId, p)
  }
  return p
}

const allCache = new WeakMap<readonly Work[], Promise<{ work: Work; text: WorkText }[]>>()

/** Every work's text (those that have been extracted). Stable per works array, for use(). */
export function allTexts(works: readonly Work[]) {
  let p = allCache.get(works)
  if (!p) {
    p = Promise.all(works.map(async (work) => ({ work, text: await workText(work.id) }))).then((all) =>
      all.filter((t): t is { work: Work; text: WorkText } => t.text !== null),
    )
    allCache.set(works, p)
  }
  return p
}
