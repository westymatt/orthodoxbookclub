import { ArrowRight, BookOpen, CalendarDays, Check, Clock } from 'lucide-react'
import { Link } from 'react-router'
import { useLibrary } from '../data/context'
import { formatMinutes, plural } from '../lib/format'
import { countRead, useProgress } from '../lib/progress'
import { listDuration, liturgicalGradient } from '../lib/liturgical'
import type { ReadingList, Work } from '../types'
import { OrthodoxCross } from './OrthodoxCross'
import { SaveButton } from './Shelf'
import { ProgressBar } from './ui'

export function ReadingListCard({ list }: { list: ReadingList }) {
  const lib = useLibrary()
  const progress = useProgress()
  const readings = lib.resolve(list)
  const done = countRead(progress, readings.map((r) => r.key))
  const complete = readings.length > 0 && done === readings.length
  const minutes = readings.reduce((n, r) => n + r.minutes, 0)
  const planned = Boolean(progress.plans[list.id])

  return (
    <Link
      to={`/lists/${list.id}`}
      className="card group relative flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-xl hover:shadow-gold/10"
    >
      {/* liturgical colour band */}
      <div className="relative h-20 overflow-hidden" style={liturgicalGradient(list.color, 120)}>
        <OrthodoxCross
          variant="budded"
          className="absolute -top-3 right-5 h-28 text-[#e6c987]/25 transition duration-500 group-hover:text-[#e6c987]/40"
        />
        <div className="absolute bottom-3 left-6 flex flex-wrap gap-1.5">
          {list.level && <BandChip>{list.level}</BandChip>}
          <BandChip>{listDuration(list)}</BandChip>
          {planned && (
            <BandChip>
              <CalendarDays className="size-3" /> Plan active
            </BandChip>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center justify-between gap-3">
          {list.audience && <span className="eyebrow">{list.audience}</span>}
          {complete && (
            <span className="flex items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 text-xs text-gold">
              <Check className="size-3" /> Complete
            </span>
          )}
        </div>
        <h3 className="mt-2 pr-6 font-display text-2xl leading-tight font-semibold group-hover:text-wine">
          {list.title}
        </h3>
        {list.subtitle && <p className="mt-1 text-sm text-muted">{list.subtitle}</p>}
        {list.description && (
          <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-pretty text-ink/80">{list.description}</p>
        )}
        <div className="mt-auto pt-6">
          <div className="mb-3 flex items-center gap-4 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <BookOpen className="size-3.5" /> {plural(readings.length, 'reading')}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="size-3.5" /> about {formatMinutes(minutes)}
            </span>
          </div>
          <ProgressBar done={done} total={readings.length} />
        </div>
      </div>
      <ArrowRight className="absolute top-[6.5rem] right-6 size-4 text-muted opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100 pointer-coarse:opacity-60" />
    </Link>
  )
}

function BandChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-[#f3e3bd] backdrop-blur-sm">
      {children}
    </span>
  )
}

export function WorkCard({ work }: { work: Work }) {
  const lib = useLibrary()
  const author = lib.father(work.author)
  return (
    // The whole card links to the work; the save button sits above that link, not inside it.
    <div className="card group relative flex gap-5 p-5 transition hover:border-gold/60 hover:shadow-xl hover:shadow-gold/10">
      <BookCover work={work} />
      <div className="min-w-0 pr-8">
        <p className="text-xs text-muted">{author?.name ?? work.author}</p>
        <h3 className="mt-0.5 font-display text-xl leading-snug font-semibold group-hover:text-wine">
          <Link to={`/library/${work.id}`} className="after:absolute after:inset-0 after:rounded-[inherit]">
            {work.title}
          </Link>
        </h3>
        {work.originalTitle && <p className="font-serif text-sm text-muted italic">{work.originalTitle}</p>}
        <p className="mt-2 line-clamp-2 text-sm text-ink/75">{work.summary}</p>
        <p className="mt-3 text-xs text-muted">
          {plural(work.chapters.length, 'chapter')}
          {work.date ? ` · ${work.date}` : ''}
        </p>
      </div>
      <SaveButton
        workId={work.id}
        iconOnly
        className="absolute top-4 right-4 z-10 grid size-8 place-items-center rounded-full text-muted transition hover:bg-surface-2 hover:text-ink"
      />
    </div>
  )
}

/** A small bound book with a gilt frame and cross, so each work has a visual identity. */
export function BookCover({ work, size = 'md' }: { work: Work; size?: 'md' | 'lg' }) {
  const lg = size === 'lg'
  return (
    <div
      className={`relative flex shrink-0 flex-col items-center justify-center rounded-l-sm rounded-r-md shadow-[0_10px_24px_-10px_rgb(0_0_0/0.5)] ${
        lg ? 'h-44 w-32 gap-3' : 'h-24 w-[4.25rem] gap-1.5'
      }`}
      style={liturgicalGradient(work.color)}
      aria-hidden
    >
      <span className="absolute inset-1.5 rounded-sm border border-[#d7b46a]/55" />
      <span className="absolute inset-y-0 left-[5px] w-px bg-black/25" />
      <span className="absolute inset-y-0 left-0 w-1 rounded-l-sm bg-gradient-to-r from-black/25 to-transparent" />
      <OrthodoxCross variant={lg ? 'budded' : 'simple'} className={`relative text-[#e6c987] ${lg ? 'h-16' : 'h-9'}`} />
      {lg && (
        <span className="relative max-w-[80%] text-center font-display text-[11px] leading-tight font-semibold tracking-[0.15em] text-[#e6c987] uppercase">
          {work.title.replace(/^The /, '')}
        </span>
      )}
    </div>
  )
}
