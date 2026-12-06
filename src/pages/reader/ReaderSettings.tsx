import { Minus, Plus, X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import {
  LINE_HEIGHTS,
  SURFACES,
  setFitWidth,
  setLineHeight,
  setNightPages,
  setSurface,
  stepTextSize,
  stepZoom,
  usePreferences,
  useFitWidth,
  useTextSize,
  useZoom,
  type Surface,
} from '../../lib/preferences'

const SURFACE_LABELS: Record<Surface, string> = { page: 'Page', sepia: 'Sepia', night: 'Night' }
const SURFACE_SWATCH: Record<Surface, string> = { page: '#ffffff', sepia: '#efe0c0', night: '#15110e' }

/** A sheet from the bottom of the screen for how the reading looks: size, spacing, surface, page fit. */
export function ReaderSettings({ open, onClose, view }: { open: boolean; onClose: () => void; view: 'pages' | 'text' }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label="Reading settings"
      className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-3xl border border-b-0 border-line bg-surface p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-ink shadow-2xl backdrop:bg-black/40"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-semibold">Reading settings</h2>
        <button
          onClick={onClose}
          className="grid size-10 place-items-center rounded-full text-muted hover:bg-surface-2"
          aria-label="Close"
        >
          <X className="size-5" />
        </button>
      </div>
      {view === 'text' ? <TextSettings /> : <PageSettings />}
    </dialog>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mt-5">
      <p className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">{label}</p>
      {children}
    </div>
  )
}

function Stepper({
  value,
  onLess,
  onMore,
  canLess,
  canMore,
  label,
}: {
  value: string
  onLess: () => void
  onMore: () => void
  canLess: boolean
  canMore: boolean
  label: string
}) {
  const btn = 'grid size-12 place-items-center rounded-full border border-line bg-surface-2 disabled:opacity-30'
  return (
    <div className="flex items-center justify-between gap-4" role="group" aria-label={label}>
      <button onClick={onLess} disabled={!canLess} className={btn} aria-label={`${label}: smaller`}>
        <Minus className="size-5" />
      </button>
      <span className="text-lg font-medium tabular-nums" aria-live="polite">
        {value}
      </span>
      <button onClick={onMore} disabled={!canMore} className={btn} aria-label={`${label}: larger`}>
        <Plus className="size-5" />
      </button>
    </div>
  )
}

function Segments<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: ReactNode }[]
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div className="grid auto-cols-fr grid-flow-col gap-2" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 text-sm transition ${
            value === o.value ? 'border-wine bg-wine-soft text-wine' : 'border-line bg-surface-2 text-muted'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Toggle({ label, text, on, onChange }: { label: string; text: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="mt-5 flex w-full items-center justify-between gap-4 rounded-xl border border-line bg-surface-2 px-4 py-3 text-left"
    >
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-muted">{text}</span>
      </span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? 'bg-wine' : 'bg-line'}`} aria-hidden>
        <span className={`absolute top-0.5 size-5 rounded-full bg-white transition-all ${on ? 'left-[1.375rem]' : 'left-0.5'}`} />
      </span>
    </button>
  )
}

function TextSettings() {
  const { size, canGrow, canShrink } = useTextSize()
  const { lineHeight, surface } = usePreferences()
  return (
    <>
      <Row label="Text size">
        <Stepper
          label="Text size"
          value={`${size} px`}
          onLess={() => stepTextSize(-1)}
          onMore={() => stepTextSize(1)}
          canLess={canShrink}
          canMore={canGrow}
        />
      </Row>
      <Row label="Line spacing">
        <Segments
          label="Line spacing"
          value={lineHeight}
          onChange={setLineHeight}
          options={LINE_HEIGHTS.map((_, i) => ({ value: i, label: ['Snug', 'Normal', 'Airy'][i] }))}
        />
      </Row>
      <Row label="Reading surface">
        <Segments
          label="Reading surface"
          value={surface}
          onChange={setSurface}
          options={SURFACES.map((s) => ({
            value: s,
            label: (
              <>
                <span className="size-4 rounded-full border border-line" style={{ background: SURFACE_SWATCH[s] }} aria-hidden />
                {SURFACE_LABELS[s]}
              </>
            ),
          }))}
        />
      </Row>
    </>
  )
}

function PageSettings() {
  const { zoom, canZoomIn, canZoomOut } = useZoom()
  const { nightPages } = usePreferences()
  const fit = useFitWidth()
  return (
    <>
      <Row label="Zoom">
        <Stepper
          label="Zoom"
          value={`${Math.round(zoom * 100)}%`}
          onLess={() => stepZoom(-1)}
          onMore={() => stepZoom(1)}
          canLess={canZoomOut}
          canMore={canZoomIn}
        />
      </Row>
      <Toggle label="Fit to the text" text="Trim the blank margins so the print is larger" on={fit} onChange={setFitWidth} />
      <Toggle label="Night pages" text="Light print on a dark page" on={nightPages} onChange={setNightPages} />
    </>
  )
}
