import { ArrowRight, BookMarked, CalendarDays } from 'lucide-react'
import { Link } from 'react-router'
import { useLibrary } from '../data/context'
import { useLists } from '../data/lists'
import { readerHref } from '../lib/format'
import { listPlanStatus } from '../lib/plan'
import { useProfile } from '../lib/profile'
import { countRead, isRead, useProgress } from '../lib/progress'

/** What to read now: plan readings that are due, then where the reader left off. Shown on Home and the dashboard. */
export function Today({ className = '' }: { className?: string }) {
  return (
    <div className={`grid grid-cols-[minmax(0,1fr)] gap-3 empty:hidden ${className}`}>
      <PlanToday />
      <ContinueReading />
    </div>
  )
}

/** The reading last opened, unless a plan card already points there. */
export function ContinueReading() {
  const lib = useLibrary()
  const lists = useLists()
  const { name } = useProfile()
  const { last, positions, plans } = useProgress()
  const work = last && lib.work(last.work)
  const chapter = work?.chapters.find((c) => c.id === last?.chapter)
  if (!last || !work || !chapter) return null
  const list = last.list ? lists.get(last.list) : undefined
  // A reading plan card already points into this list.
  if (list && plans[list.id]) return null
  const page = positions[`${work.id}/${chapter.id}`]

  return (
    <Link
      to={readerHref(last, list?.id)}
      className="card group flex items-center gap-4 border-gold/40 bg-gold-soft/40 p-5 transition hover:bg-gold-soft/70"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gold text-white dark:text-paper">
        <BookMarked className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="eyebrow">{name.trim() ? `Welcome back, ${name.trim()}` : 'Continue where you left off'}</p>
        <p className="truncate font-display text-xl font-semibold">
          {work.title}: {chapter.title}
        </p>
        <p className="text-xs text-muted">
          {[list && `from ${list.title}`, page && `page ${page}`].filter(Boolean).join(' · ')}
        </p>
      </div>
      <ArrowRight className="ml-auto size-5 shrink-0 text-gold transition group-hover:translate-x-1" />
    </Link>
  )
}

/** For each active reading plan: what is due now, and the next unread reading in it. */
export function PlanToday() {
  const lib = useLibrary()
  const lists = useLists()
  const progress = useProgress()
  const due = Object.entries(progress.plans).flatMap(([id, plan]) => {
    const list = lists.get(id)
    if (!list) return []
    const readings = lib.resolve(list)
    if (!readings.length) return []
    const status = listPlanStatus(list, plan.start, countRead(progress, readings.map((r) => r.key)))
    const next = readings.find((r) => !isRead(progress, r.key))
    return status.finished || !next ? [] : [{ list, status, next }]
  })
  if (!due.length) return null

  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-3" aria-label="Your reading plans">
      {due.map(({ list, status, next }) => (
        <Link
          key={list.id}
          to={readerHref(next, list.id)}
          className="card group flex items-center gap-4 p-5 transition hover:border-gold/60"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-wine text-white dark:text-paper">
            <CalendarDays className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="eyebrow">
              {list.title} · {status.label}
              {status.behind > 0 && <span className="text-wine normal-case tracking-normal"> · {status.behind} behind</span>}
            </p>
            <p className="truncate font-display text-xl font-semibold">
              {next.title ?? `${next.chapterData.label}: ${next.chapterData.title}`}
            </p>
            <p className="text-xs text-muted italic">{next.workData.title}</p>
          </div>
          <ArrowRight className="ml-auto size-5 shrink-0 text-wine transition group-hover:translate-x-1" />
        </Link>
      ))}
    </section>
  )
}
