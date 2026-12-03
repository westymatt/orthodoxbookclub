import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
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
