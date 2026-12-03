import { asRecord, createPersistentStore, useStore } from './store'

/** Everything about the visitor's reading, kept in this browser. */
export interface ProgressState {
  /** reading key ("workId/chapterId") -> ISO date it was marked read */
  read: Record<string, string>
  /** reading key -> the PDF page the reader was last on */
  positions: Record<string, number>
  /** list id -> reading plan */
  plans: Record<string, { start: string }>
  /** YYYY-MM-DD -> seconds spent reading that day */
  activity: Record<string, number>
  last?: { work: string; chapter: string; list?: string; at: string }
}

export const PROGRESS_KEY = 'early-fathers:progress:v1'

const store = createPersistentStore<ProgressState>(
  PROGRESS_KEY,
  () => ({ read: {}, positions: {}, plans: {}, activity: {} }),
  (raw) => {
    const r = asRecord(raw)
    return {
      read: asRecord(r.read) as ProgressState['read'],
      positions: asRecord(r.positions) as ProgressState['positions'],
      plans: asRecord(r.plans) as ProgressState['plans'],
      activity: asRecord(r.activity) as ProgressState['activity'],
      last: r.last as ProgressState['last'],
    }
  },
)

export const useProgress = () => useStore(store)

export const isRead = (s: ProgressState, key: string) => key in s.read
export const countRead = (s: ProgressState, keys: string[]) => keys.filter((k) => k in s.read).length

export function setRead(key: string, value: boolean) {
  store.set((s) => {
    const read = { ...s.read }
    const positions = { ...s.positions }
    if (value) {
      read[key] = new Date().toISOString()
      delete positions[key] // finished: next time, start from the beginning
    } else delete read[key]
    return { ...s, read, positions }
  })
}

export function clearRead(keys: string[]) {
  store.set((s) => {
    const read = { ...s.read }
    for (const k of keys) delete read[k]
    return { ...s, read }
  })
}

export function recordVisit(work: string, chapter: string, list?: string) {
  store.set((s) => ({ ...s, last: { work, chapter, list, at: new Date().toISOString() } }))
}

export function savePosition(key: string, page: number) {
  if (store.get().positions[key] === page) return
  store.set((s) => ({ ...s, positions: { ...s.positions, [key]: page } }))
}

export function startPlan(listId: string, start: string) {
  store.set((s) => ({ ...s, plans: { ...s.plans, [listId]: { start } } }))
}

export function endPlan(listId: string) {
  store.set((s) => {
    const plans = { ...s.plans }
    delete plans[listId]
    return { ...s, plans }
  })
}

/** Add reading time to a day's total. */
export function addActivity(date: string, seconds: number) {
  store.set((s) => ({ ...s, activity: { ...s.activity, [date]: (s.activity[date] ?? 0) + seconds } }))
}

