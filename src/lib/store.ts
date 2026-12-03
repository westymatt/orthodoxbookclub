import { useCallback, useSyncExternalStore } from 'react'

/**
 * A tiny external store persisted to localStorage. All visitor state (progress,
 * notes, preferences) lives in the browser; there is no server.
 * Changes made in other tabs are picked up through the `storage` event.
 */
export interface PersistentStore<T> {
  get(): T
  set(next: T | ((prev: T) => T)): void
  subscribe(listener: () => void): () => void
}

export function createPersistentStore<T>(
  key: string,
  fallback: () => T,
  normalize: (raw: unknown) => T = (raw) => raw as T,
): PersistentStore<T> {
  const listeners = new Set<() => void>()

  const read = (): T => {
    try {
      const raw = localStorage.getItem(key)
      return raw === null ? fallback() : normalize(JSON.parse(raw))
    } catch {
      return fallback()
    }
  }

  let state = read()
  const emit = () => listeners.forEach((l) => l())

  const onStorage = (e: StorageEvent) => {
    if (e.key !== key) return
    state = read()
    emit()
  }

  return {
    get: () => state,
    set(next) {
      state = typeof next === 'function' ? (next as (prev: T) => T)(state) : next
      try {
        localStorage.setItem(key, JSON.stringify(state))
      } catch {
        // Storage full or disabled (e.g. private mode): keep the value in memory.
      }
      emit()
    },
    subscribe(listener) {
      if (listeners.size === 0) window.addEventListener('storage', onStorage)
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0) window.removeEventListener('storage', onStorage)
      }
    },
  }
}

export function useStore<T>(store: PersistentStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get)
}

/** Narrow an unknown JSON value to a plain object. */
export function asRecord(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
}

/**
 * Small UI choices worth remembering between visits (filters, last selections),
 * all in one store. Use like useState: `const [tag, setTag] = usePersisted('library.tag', null)`.
 */
const ui = createPersistentStore<Record<string, unknown>>('early-fathers:ui:v1', () => ({}), asRecord)

export function usePersisted<T>(name: string, initial: T): [T, (value: T) => void] {
  const all = useStore(ui)
  const stored = all[name]
  // A stored value of a different type (from an older version) falls back to the default.
  const value = stored !== undefined && typeof stored === typeof initial ? (stored as T) : initial
  const set = useCallback((next: T) => ui.set((s) => ({ ...s, [name]: next })), [name])
  return [value, set]
}
