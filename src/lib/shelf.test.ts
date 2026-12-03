import { describe, expect, it } from 'vitest'
import {
  addToList,
  createList,
  deleteList,
  getShelf,
  listId,
  moveInList,
  normalizeShelf,
  removeFromList,
  toReadingList,
  toggleSaved,
} from './shelf'

describe('shelf', () => {
  it('makes readable, unique list ids', () => {
    expect(listId('Lent 2027', [])).toBe('my-lent-2027')
    expect(listId('Lent 2027', ['my-lent-2027'])).toBe('my-lent-2027-2')
    expect(listId('  ', [])).toBe('my-list')
    expect(listId('Théotokos!', [])).toBe('my-theotokos')
  })

  it('keeps only well-formed lists from storage', () => {
    const s = normalizeShelf({
      saved: { a: '2026-01-01' },
      lists: [
        { id: 'essentials', title: 'not mine' },
        { id: 'my-x', title: '', color: 'pink', perSection: 0, readings: [{ work: 'w', chapter: 'c' }, { work: 1 }] },
      ],
    })
    expect(s.saved).toEqual({ a: '2026-01-01' })
    expect(s.lists).toHaveLength(1)
    expect(s.lists[0]).toMatchObject({ id: 'my-x', title: 'My reading list', color: 'blue', perSection: 2 })
    expect(s.lists[0].readings).toEqual([{ work: 'w', chapter: 'c' }])
  })

  it('groups a custom list into weeks or days', () => {
    const [list] = normalizeShelf({
      lists: [
        {
          id: 'my-a',
          title: 'A',
          pace: 'daily',
          perSection: 2,
          readings: [1, 2, 3].map((n) => ({ work: 'w', chapter: `c${n}` })),
        },
      ],
    }).lists
    const rl = toReadingList(list)
    expect(rl.sections.map((s) => [s.title, s.readings.length])).toEqual([
      ['Day 1', 2],
      ['Day 2', 1],
    ])
    expect(toReadingList(list)).toBe(rl) // the same object, so lib.resolve() can cache it
  })

  // Without localStorage (as here) the store keeps its state in memory.
  it('creates, edits and deletes lists, and saves books', () => {
    const chapters = (id: string) => getShelf().lists.find((l) => l.id === id)?.readings.map((r) => r.chapter)
    const id = createList('Lent', { work: 'w', chapter: 'a' })
    addToList(id, { work: 'w', chapter: 'b' })
    addToList(id, { work: 'w', chapter: 'a' }) // already there
    moveInList(id, 1, -1)
    expect(chapters(id)).toEqual(['b', 'a'])
    removeFromList(id, 'w', 'b')
    expect(chapters(id)).toEqual(['a'])
    expect(createList('Lent')).toBe('my-lent-2')
    deleteList(id)
    expect(chapters(id)).toBeUndefined()

    toggleSaved('w')
    expect(getShelf().saved.w).toBeTruthy()
    toggleSaved('w')
    expect(getShelf().saved.w).toBeUndefined()
  })
})
