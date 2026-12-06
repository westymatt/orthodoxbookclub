import { ChevronLeft, ChevronRight, Type } from 'lucide-react'
import { Link } from 'react-router'
import { setView, useReaderView } from '../../lib/preferences'
import { useScrollFraction } from './useScrollFraction'
import type { Stop } from './useReadingContext'

/**
 * The reader's controls for a phone: a bar at the bottom of the screen, where a thumb reaches it.
 * Previous / next reading, which page you are on, the Pages / Text switch and the reading settings.
 */
export function MobileBar({
  prev,
  next,
  page,
  startPage,
  endPage,
  textAvailable,
  onSettings,
}: {
  prev?: Stop
  next?: Stop
  /** The page currently in view, if known. */
  page?: number
  startPage: number
  endPage: number
  textAvailable: boolean
  onSettings: () => void
}) {
  const preferred = useReaderView()
  const view = textAvailable ? preferred : 'pages'
  const percent = Math.round(useScrollFraction() * 100)

  return (
    <nav
      aria-label="Reader controls"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden print:hidden"
    >
      <div className="mx-auto flex h-14 max-w-xl items-center gap-1 px-2">
        <StopLink stop={prev} dir="prev" />

        {textAvailable && (
          <div className="flex shrink-0 rounded-full border border-line bg-surface p-0.5 text-xs" role="group" aria-label="View">
            {(['pages', 'text'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                aria-pressed={view === v}
                className={`rounded-full px-3 py-1.5 capitalize transition ${
                  view === v ? 'bg-wine text-white dark:text-paper' : 'text-muted'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        )}

        <p className="min-w-0 flex-1 text-center text-xs leading-tight text-muted tabular-nums" aria-live="off">
          <span className="block font-medium text-ink">{page ? `Page ${page}` : 'Reading'}</span>
          <span className="block">
            {page ? `${page - startPage + 1} of ${endPage - startPage + 1} · ` : ''}
            {percent}%
          </span>
        </p>

        <button
          onClick={onSettings}
          className="grid size-11 shrink-0 place-items-center rounded-full text-muted active:bg-surface-2"
          aria-label="Reading settings"
          title="Reading settings"
        >
          <Type className="size-5" />
        </button>

        <StopLink stop={next} dir="next" />
      </div>
    </nav>
  )
}

function StopLink({ stop, dir }: { stop?: Stop; dir: 'prev' | 'next' }) {
  const Icon = dir === 'prev' ? ChevronLeft : ChevronRight
  const label = dir === 'prev' ? 'Previous reading' : 'Next reading'
  const cls = 'grid size-11 shrink-0 place-items-center rounded-full'
  if (!stop)
    return (
      <span className={`${cls} text-muted/30`} aria-hidden>
        <Icon className="size-6" />
      </span>
    )
  return (
    <Link to={stop.href} rel={dir} className={`${cls} text-ink active:bg-surface-2`} aria-label={`${label}: ${stop.chapter.title}`}>
      <Icon className="size-6" />
    </Link>
  )
}
