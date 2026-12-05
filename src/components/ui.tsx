import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useState, type ComponentType, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useLibrary } from '../data/context'
import { OrthodoxCross } from './OrthodoxCross'

/** Sets the document title (React 19 hoists <title> into <head>). */
export function PageTitle({ children }: { children?: string }) {
  const { site } = useLibrary()
  return <title>{children ? `${children} · ${site.title}` : `${site.title} · ${site.tagline}`}</title>
}

export function PageHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string
  title: string
  children?: ReactNode
}) {
  return (
    <header className="max-w-3xl">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-3 font-display text-5xl font-semibold tracking-tight text-balance sm:text-6xl">{title}</h1>
      {children && <div className="mt-4 text-lg leading-relaxed text-pretty text-muted">{children}</div>}
    </header>
  )
}

export function SectionHeading({ title, to, linkLabel }: { title: string; to?: string; linkLabel?: string }) {
  return (
    <div className="flex items-end justify-between gap-4 border-b border-line pb-3">
      <h2 className="font-display text-3xl font-semibold">{title}</h2>
      {to && (
        <Link to={to} className="group flex shrink-0 items-center gap-1 text-sm text-wine">
          {linkLabel}
          <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  )
}

/** A centred rule with a small cross, optionally labelled. */
export function Ornament({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <div className={`flex items-center gap-4 text-gold ${className}`}>
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-gold/40" />
      {children ? (
        <span className="text-center font-display text-sm font-semibold tracking-[0.2em] uppercase lining-nums">
          {children}
        </span>
      ) : (
        <OrthodoxCross className="h-4" />
      )}
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-gold/40" />
    </div>
  )
}

export function ProgressBar({ done, total, className = '' }: { done: number; total: number; className?: string }) {
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2"
        role="progressbar"
        aria-label="Readings finished"
        aria-valuenow={done}
        aria-valuemin={0}
        aria-valuemax={total}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-gold/70 to-gold transition-[width] duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="shrink-0 text-xs text-muted tabular-nums">
        {done}/{total}
      </span>
    </div>
  )
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="group inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink print:hidden">
      <ArrowLeft className="size-4 transition group-hover:-translate-x-0.5" />
      {children}
    </Link>
  )
}

/** A toggleable filter chip. */
export function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3 py-1 text-xs transition ${
        active ? 'border-wine bg-wine text-white dark:text-paper' : 'border-line bg-surface text-muted hover:text-ink'
      }`}
    >
      {children}
    </button>
  )
}

/** A numbered row of cards: "1 Choose a list, 2 Read slowly, 3 …". */
export function Steps({
  items,
  className = '',
}: {
  items: { icon: ComponentType<{ className?: string }>; title: string; text: string }[]
  className?: string
}) {
  return (
    <ol className={`grid gap-4 sm:grid-cols-2 ${items.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} ${className}`}>
      {items.map((s, i) => (
        <li key={s.title} className="relative rounded-2xl border border-line/80 p-6">
          <span className="absolute top-5 right-6 font-display text-4xl text-gold/30 lining-nums">{i + 1}</span>
          <s.icon className="size-6 text-wine" />
          <h3 className="mt-4 font-display text-xl font-semibold">{s.title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.text}</p>
        </li>
      ))}
    </ol>
  )
}

/** A centred quotation beneath an ornament. */
export function Quote({ children, cite }: { children: ReactNode; cite: ReactNode }) {
  return (
    <figure className="mx-auto mt-24 max-w-3xl text-center">
      <Ornament />
      <blockquote className="mt-8 font-serif text-2xl leading-relaxed text-balance italic sm:text-3xl">
        “{children}”
      </blockquote>
      <figcaption className="mt-4 text-sm text-muted">{cite}</figcaption>
    </figure>
  )
}

/** A quiet button that asks "Are you sure?" inline before doing something destructive. */
export function ConfirmButton({
  question,
  action,
  onConfirm,
  children,
  className = '',
}: {
  question: string
  /** Label of the confirming button, e.g. "Delete" */
  action: string
  onConfirm: () => void
  children: ReactNode
  className?: string
}) {
  const [asking, setAsking] = useState(false)
  if (!asking)
    return (
      <button className={`btn py-1.5 text-muted hover:text-ink ${className}`} onClick={() => setAsking(true)}>
        {children}
      </button>
    )
  return (
    <span className={`flex flex-wrap items-center gap-2 text-sm ${className}`} role="group">
      {question}
      <button
        className="btn bg-wine-soft py-1.5 text-wine"
        onClick={() => {
          setAsking(false)
          onConfirm()
        }}
      >
        {action}
      </button>
      <button className="btn py-1.5 text-muted" onClick={() => setAsking(false)}>
        Cancel
      </button>
    </span>
  )
}

/** A labelled text field that saves as you type. */
export function Field({
  label,
  value,
  onChange,
  placeholder,
  hint,
  list,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  hint?: ReactNode
  /** id of a <datalist> of suggestions */
  list?: string
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        list={list}
        maxLength={120}
        className="w-full rounded-xl border border-line bg-surface px-3 py-2 outline-none placeholder:text-muted/70 focus:border-gold"
      />
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  )
}
