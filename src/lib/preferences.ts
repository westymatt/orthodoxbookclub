import { useEffect } from 'react'
import { asRecord, createPersistentStore, useStore } from './store'

export type Theme = 'light' | 'dark'
/** "pages": the PDF pages as printed. "text": the extracted text, reflowed. */
export type ReaderView = 'pages' | 'text'

export const ZOOM_LEVELS = [0.75, 0.9, 1, 1.15, 1.3, 1.5] as const
export const TEXT_SIZES = [16, 18, 20, 22, 25] as const
const DEFAULT_ZOOM = 2
const DEFAULT_TEXT_SIZE = 2

interface Preferences {
  /** null = follow the operating system */
  theme: Theme | null
  zoom: number
  textSize: number
  view: ReaderView
  /** Hide the site header and footer while reading. */
  focus: boolean
}

export const PREFERENCES_KEY = 'early-fathers:preferences:v1'

const index = (raw: unknown, length: number, fallback: number) => {
  const n = Number(raw)
  return Number.isInteger(n) && n >= 0 && n < length ? n : fallback
}

const store = createPersistentStore<Preferences>(
  PREFERENCES_KEY,
  () => ({ theme: null, zoom: DEFAULT_ZOOM, textSize: DEFAULT_TEXT_SIZE, view: 'pages', focus: false }),
  (raw) => {
    const r = asRecord(raw)
    return {
      theme: r.theme === 'light' || r.theme === 'dark' ? r.theme : null,
      zoom: index(r.zoom, ZOOM_LEVELS.length, DEFAULT_ZOOM),
      textSize: index(r.textSize, TEXT_SIZES.length, DEFAULT_TEXT_SIZE),
      view: r.view === 'text' ? 'text' : 'pages',
      focus: r.focus === true,
    }
  },
)

export const usePreferences = () => useStore(store)

const systemTheme = (): Theme => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

/** The active theme; also keeps the `dark` class on <html> in sync. */
export function useTheme(): Theme {
  const theme = usePreferences().theme ?? systemTheme()
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])
  return theme
}

export function toggleTheme() {
  const current = store.get().theme ?? systemTheme()
  store.set((p) => ({ ...p, theme: current === 'dark' ? 'light' : 'dark' }))
}

export function useZoom() {
  const i = usePreferences().zoom
  return { zoom: ZOOM_LEVELS[i], canZoomOut: i > 0, canZoomIn: i < ZOOM_LEVELS.length - 1 }
}

export function useTextSize() {
  const i = usePreferences().textSize
  return { size: TEXT_SIZES[i], canShrink: i > 0, canGrow: i < TEXT_SIZES.length - 1 }
}

const clampStep = (value: number, delta: number, length: number) => Math.max(0, Math.min(length - 1, value + delta))

export const stepZoom = (delta: number) => store.set((p) => ({ ...p, zoom: clampStep(p.zoom, delta, ZOOM_LEVELS.length) }))
export const stepTextSize = (delta: number) =>
  store.set((p) => ({ ...p, textSize: clampStep(p.textSize, delta, TEXT_SIZES.length) }))
export const setView = (view: ReaderView) => store.set((p) => ({ ...p, view }))
export const setFocus = (focus: boolean) => store.set((p) => ({ ...p, focus }))
