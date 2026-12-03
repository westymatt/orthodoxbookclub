import { describe, expect, it } from 'vitest'
import { checkBackup, createBackup, restoreBackup } from './backup'

/** A minimal in-memory Storage. */
function memoryStorage(init: Record<string, string> = {}): Storage {
  const m = new Map(Object.entries(init))
  return {
    get length() {
      return m.size
    },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
  }
}

describe('backup', () => {
  it('saves only this site’s keys', () => {
    const s = memoryStorage({ 'early-fathers:notes:v1': '{"a/b":"hi"}', other: '1' })
    const b = createBackup(s)
    expect(b.data).toEqual({ 'early-fathers:notes:v1': { 'a/b': 'hi' } })
    expect(checkBackup(b)).toBeNull()
  })

  it('rejects foreign files', () => {
    expect(checkBackup({ hello: 1 })).toMatch(/not a backup/)
    expect(checkBackup({ format: 'early-fathers-backup', version: 1, data: { evil: 1 } })).toMatch(/unexpected/)
  })

  it('replaces existing data on restore', () => {
    const s = memoryStorage({ 'early-fathers:progress:v1': '{}', 'early-fathers:old': '1', other: 'keep' })
    restoreBackup({ format: 'early-fathers-backup', version: 1, created: '', data: { 'early-fathers:notes:v1': { x: 'y' } } }, s)
    expect(s.getItem('early-fathers:old')).toBeNull()
    expect(s.getItem('early-fathers:notes:v1')).toBe('{"x":"y"}')
    expect(s.getItem('other')).toBe('keep')
  })
})
