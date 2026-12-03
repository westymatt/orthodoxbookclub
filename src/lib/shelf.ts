import type { CoverColor, Pace, ReadingList } from '../types'
import { asRecord, createPersistentStore, useStore } from './store'

/*
 * The reader's own shelf: books saved from the library, and reading lists they
 * build themselves. Custom lists become ordinary ReadingLists (toReadingList),
 * so progress, plans, printing and the reader all work with them unchanged.
 */

export interface CustomList {
  /** Always starts with "my-", so it never collides with a curated list. */
  id: string
  title: string
  description: string
  color: CoverColor
  pace: Pace
  /** Readings per week (or day) when followed as a plan. */
  perSection: number
  readings: { work: string; chapter: string }[]
  created: string
}

export interface Shelf {
  /** work id -> ISO date it was saved */
  saved: Record<string, string>
  lists: CustomList[]
}

export const SHELF_KEY = 'early-fathers:shelf:v1'
export const LIST_COLORS: CoverColor[] = ['wine', 'blue', 'green', 'purple', 'gold']
export const isCustomList = (id: string) => id.startsWith('my-')

export function normalizeShelf(raw: unknown): Shelf {
  const r = asRecord(raw)
  const lists = Array.isArray(r.lists) ? r.lists : []
  return {
    saved: asRecord(r.saved) as Shelf['saved'],
    lists: lists
      .map(asRecord)
      .filter((l) => typeof l.id === 'string' && isCustomList(l.id))
      .map((l) => ({
        id: l.id as string,
        title: typeof l.title === 'string' && l.title.trim() ? l.title : 'My reading list',
        description: typeof l.description === 'string' ? l.description : '',
        color: LIST_COLORS.includes(l.color as CoverColor) ? (l.color as CoverColor) : 'blue',
        pace: l.pace === 'daily' ? 'daily' : 'weekly',
        perSection: Number.isInteger(l.perSection) && (l.perSection as number) > 0 ? (l.perSection as number) : 2,
        readings: (Array.isArray(l.readings) ? l.readings : [])
          .map(asRecord)
          .filter((x) => typeof x.work === 'string' && typeof x.chapter === 'string')
          .map((x) => ({ work: x.work as string, chapter: x.chapter as string })),
        created: typeof l.created === 'string' ? l.created : '',
      })),
  }
}

const store = createPersistentStore<Shelf>(SHELF_KEY, () => ({ saved: {}, lists: [] }), normalizeShelf)

export const useShelf = () => useStore(store)
export const getShelf = () => store.get()

/* ---------- saved books ---------- */

export function toggleSaved(workId: string) {
  store.set((s) => {
    const saved = { ...s.saved }
    if (saved[workId]) delete saved[workId]
    else saved[workId] = new Date().toISOString()
    return { ...s, saved }
  })
}

/* ---------- custom lists ---------- */

/** A readable, unique id from a title: "Lent 2027" -> "my-lent-2027". */
export function listId(title: string, taken: string[]): string {
  const slug =
    title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'list'
  let id = `my-${slug}`
  for (let n = 2; taken.includes(id); n++) id = `my-${slug}-${n}`
  return id
}

const update = (id: string, change: (l: CustomList) => CustomList) =>
  store.set((s) => ({ ...s, lists: s.lists.map((l) => (l.id === id ? change(l) : l)) }))

/** Create a list (optionally with a first reading) and return its id. */
export function createList(title: string, first?: { work: string; chapter: string }): string {
  const id = listId(title, store.get().lists.map((l) => l.id))
  const list: CustomList = {
    id,
    title: title.trim() || 'My reading list',
    description: '',
    color: LIST_COLORS[store.get().lists.length % LIST_COLORS.length],
    pace: 'weekly',
    perSection: 2,
    readings: first ? [first] : [],
    created: new Date().toISOString(),
  }
  store.set((s) => ({ ...s, lists: [...s.lists, list] }))
  return id
}

export const editList = (id: string, patch: Partial<Omit<CustomList, 'id' | 'readings'>>) =>
  update(id, (l) => ({ ...l, ...patch }))

export const deleteList = (id: string) => store.set((s) => ({ ...s, lists: s.lists.filter((l) => l.id !== id) }))

export const inList = (list: CustomList, work: string, chapter: string) =>
  list.readings.some((r) => r.work === work && r.chapter === chapter)

export function addToList(id: string, reading: { work: string; chapter: string }) {
  update(id, (l) => (inList(l, reading.work, reading.chapter) ? l : { ...l, readings: [...l.readings, reading] }))
}

export function removeFromList(id: string, work: string, chapter: string) {
  update(id, (l) => ({ ...l, readings: l.readings.filter((r) => r.work !== work || r.chapter !== chapter) }))
}

/** Move the reading at `index` up (-1) or down (+1). */
export function moveInList(id: string, index: number, delta: -1 | 1) {
  update(id, (l) => {
    const to = index + delta
    if (to < 0 || to >= l.readings.length) return l
    const readings = [...l.readings]
    ;[readings[index], readings[to]] = [readings[to], readings[index]]
    return { ...l, readings }
  })
}

/* ---------- as a ReadingList ---------- */

// One ReadingList object per stored list object, so lib.resolve()'s cache keeps working.
const converted = new WeakMap<CustomList, ReadingList>()

/** The custom list as a ReadingList, its readings grouped into weeks (or days) of `perSection`. */
export function toReadingList(list: CustomList): ReadingList {
  const cached = converted.get(list)
  if (cached) return cached
  const unit = list.pace === 'daily' ? 'Day' : 'Week'
  const sections = []
  for (let i = 0; i < list.readings.length; i += list.perSection)
    sections.push({ title: `${unit} ${sections.length + 1}`, readings: list.readings.slice(i, i + list.perSection) })
  const result: ReadingList = {
    id: list.id,
    title: list.title,
    description: list.description || undefined,
    audience: 'My list',
    color: list.color,
    pace: list.pace,
    sections,
  }
  converted.set(list, result)
  return result
}
