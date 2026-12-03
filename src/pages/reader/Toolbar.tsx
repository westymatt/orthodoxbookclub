import { ArrowLeft, ExternalLink, Maximize2, Minimize2, Minus, Plus } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  setFocus,
  setView,
  stepTextSize,
  stepZoom,
  usePreferences,
  useTextSize,
  useZoom,
  type ReaderView,
} from '../../lib/preferences'

export function ReaderToolbar({
  backTo,
  backLabel,
  position,
  pdfHref,
  page,
  textAvailable,
}: {
  backTo: string
  backLabel: string
  position: string
  pdfHref: string
  /** The page currently in view, if known. */
  page?: number
  textAvailable: boolean
}) {
  const { view, focus } = usePreferences()
  const activeView: ReaderView = textAvailable ? view : 'pages'

  return (
    <div
      className={`sticky z-20 border-b border-line/70 bg-paper/90 backdrop-blur-md print:hidden ${
        focus ? 'top-0' : 'top-16 max-md:top-[6.4rem]'
      }`}
    >
      <div className="mx-auto flex h-12 max-w-5xl items-center gap-2 px-3 text-sm sm:gap-3 sm:px-6">
        <Link to={backTo} className="flex min-w-0 items-center gap-1.5 text-muted hover:text-ink">
          <ArrowLeft className="size-4 shrink-0" />
          <span className="truncate max-sm:sr-only">{backLabel}</span>
        </Link>
        <span className="ml-auto hidden shrink-0 text-xs text-muted tabular-nums lg:block">
          {position}
          {page ? ` · page ${page}` : ''}
        </span>

        {textAvailable && (
          <div
            className="ml-auto flex shrink-0 rounded-full border border-line bg-surface p-0.5 text-xs lg:ml-0"
            role="group"
            aria-label="View"
          >
            {(['pages', 'text'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                aria-pressed={activeView === v}
                className={`rounded-full px-3 py-1 capitalize transition ${
                  activeView === v ? 'bg-wine text-white dark:text-paper' : 'text-muted hover:text-ink'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        )}

        {activeView === 'pages' ? <ZoomControls /> : <TextSizeControls />}

        <IconButton
          onClick={() => setFocus(!focus)}
          label={focus ? 'Leave focus mode (F)' : 'Focus mode (F)'}
          className={textAvailable ? '' : 'ml-auto lg:ml-0'}
        >
          {focus ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
        </IconButton>
        <a
          href={pdfHref}
          target="_blank"
          rel="noreferrer"
          className="hidden size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-ink sm:grid"
          title="Open in the full PDF"
          aria-label="Open in the full PDF"
        >
          <ExternalLink className="size-4" />
        </a>
      </div>
      <ScrollProgress />
    </div>
  )
}

function IconButton({
  onClick,
  label,
  children,
  className = '',
}: {
  onClick: () => void
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-ink ${className}`}
    >
      {children}
    </button>
  )
}

function Stepper({
  label,
  value,
  onLess,
  onMore,
  canLess,
  canMore,
  lessIcon,
  moreIcon,
}: {
  label: string
  value: ReactNode
  onLess: () => void
  onMore: () => void
  canLess: boolean
  canMore: boolean
  lessIcon: ReactNode
  moreIcon: ReactNode
}) {
  return (
    <div className="flex shrink-0 items-center rounded-full border border-line bg-surface" role="group" aria-label={label}>
      <button
        onClick={onLess}
        disabled={!canLess}
        className="grid size-8 place-items-center text-muted hover:text-ink disabled:opacity-30"
        aria-label={`${label}: smaller`}
      >
        {lessIcon}
      </button>
      <span className="w-10 text-center text-xs tabular-nums max-sm:hidden" aria-live="polite">
        {value}
      </span>
      <button
        onClick={onMore}
        disabled={!canMore}
        className="grid size-8 place-items-center text-muted hover:text-ink disabled:opacity-30"
        aria-label={`${label}: larger`}
      >
        {moreIcon}
      </button>
    </div>
  )
}

function ZoomControls() {
  const { zoom, canZoomIn, canZoomOut } = useZoom()
  return (
    <Stepper
      label="Zoom"
      value={`${Math.round(zoom * 100)}%`}
      onLess={() => stepZoom(-1)}
      onMore={() => stepZoom(1)}
      canLess={canZoomOut}
      canMore={canZoomIn}
      lessIcon={<Minus className="size-3.5" />}
      moreIcon={<Plus className="size-3.5" />}
    />
  )
}

function TextSizeControls() {
  const { size, canGrow, canShrink } = useTextSize()
  return (
    <Stepper
      label="Text size"
      value={`${size}px`}
      onLess={() => stepTextSize(-1)}
      onMore={() => stepTextSize(1)}
      canLess={canShrink}
      canMore={canGrow}
      lessIcon={<span className="font-serif text-xs">A</span>}
      moreIcon={<span className="font-serif text-base leading-none">A</span>}
    />
  )
}

/** A thin gilded line showing how far down the page the reader has scrolled. */
function ScrollProgress() {
  const [fraction, setFraction] = useState(0)

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const max = document.documentElement.scrollHeight - innerHeight
      setFraction(max > 0 ? Math.min(1, scrollY / max) : 0)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <div className="absolute inset-x-0 -bottom-px h-0.5" aria-hidden>
      <div className="h-full origin-left bg-gold" style={{ transform: `scaleX(${fraction})` }} />
    </div>
  )
}
