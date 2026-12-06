import { useEffect, useSyncExternalStore } from 'react'
import { asRecord, createPersistentStore, useStore } from './store'

export type Theme = 'light' | 'dark'
/** "pages": the PDF pages as printed. "text": the extracted text, reflowed. */
export type ReaderView = 'pages' | 'text'

/** The reading surface of the Text view. */
export type Surface = 'page' | 'sepia' | 'night'
export const SURFACES: Surface[] = ['page', 'sepia', 'night']
export const LINE_HEIGHTS = [1.55, 1.75, 1.95] as const
const DEFAULT_LINE_HEIGHT = 1

export const ZOOM_LEVELS = [0.75, 0.9, 1, 1.15, 1.3, 1.5] as const
export const TEXT_SIZES = [16, 18, 20, 22, 25] as const
const DEFAULT_ZOOM = 2
const DEFAULT_TEXT_SIZE = 2

export interface Preferences {
  /** null = follow the operating system */
  theme: Theme | null
  zoom: number
  textSize: number
  /** null = not chosen yet: the Text view on a phone, the Pages view elsewhere. */
  view: ReaderView | null
  /** Hide the site header and footer while reading. */
  focus: boolean
  /** Index into LINE_HEIGHTS (Text view). */
  lineHeight: number
  surface: Surface
  /** Crop the PDF pages' side margins so the text is larger. null = on for phones only. */
  fitWidth: boolean | null
  /** Invert the PDF pages for reading in the dark. */
  nightPages: boolean
}

export const PREFERENCES_KEY = 'early-fathers:preferences:v1'

const index = (raw: unknown, length: number, fallback: number) => {
  const n = Number(raw)
  return Number.isInteger(n) && n >= 0 && n < length ? n : fallback
}

export function normalizePreferences(raw: unknown): Preferences {
  const r = asRecord(raw)
  return {
    theme: r.theme === 'light' || r.theme === 'dark' ? r.theme : null,
    zoom: index(r.zoom, ZOOM_LEVELS.length, DEFAULT_ZOOM),
    textSize: index(r.textSize, TEXT_SIZES.length, DEFAULT_TEXT_SIZE),
    view: r.view === 'text' || r.view === 'pages' ? r.view : null,
    focus: r.focus === true,
    lineHeight: index(r.lineHeight, LINE_HEIGHTS.length, DEFAULT_LINE_HEIGHT),
    surface: SURFACES.includes(r.surface as Surface) ? (r.surface as Surface) : 'page',
    fitWidth: typeof r.fitWidth === 'boolean' ? r.fitWidth : null,
    nightPages: r.nightPages === true,
  }
}

const store = createPersistentStore<Preferences>(PREFERENCES_KEY, () => normalizePreferences({}), normalizePreferences)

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

const PHONE = '(max-width: 767px)'

/** True on a phone-sized screen; follows rotation and window resizing. */
export function useIsPhone(): boolean {
  return useSyncExternalStore(
    (notify) => {
      const mq = matchMedia(PHONE)
      mq.addEventListener('change', notify)
      return () => mq.removeEventListener('change', notify)
    },
    () => matchMedia(PHONE).matches,
  )
}

/** The view to show: the reader's choice, else Text on a phone and Pages elsewhere. */
export function useReaderView(): ReaderView {
  const { view } = usePreferences()
  const phone = useIsPhone()
  return view ?? (phone ? 'text' : 'pages')
}

/** Whether the PDF pages' margins are cropped. */
export function useFitWidth(): boolean {
  const { fitWidth } = usePreferences()
  const phone = useIsPhone()
  return fitWidth ?? phone
}

export const setLineHeight = (lineHeight: number) => store.set((p) => ({ ...p, lineHeight: index(lineHeight, LINE_HEIGHTS.length, DEFAULT_LINE_HEIGHT) }))
export const setSurface = (surface: Surface) => store.set((p) => ({ ...p, surface }))
export const setFitWidth = (fitWidth: boolean) => store.set((p) => ({ ...p, fitWidth }))
export const setNightPages = (nightPages: boolean) => store.set((p) => ({ ...p, nightPages }))
