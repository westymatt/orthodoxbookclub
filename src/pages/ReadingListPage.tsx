import { ArrowRight, CalendarDays, Check, Clock, Download, NotebookPen, Printer, RotateCcw, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { LITURGICAL, listDuration, liturgicalGradient } from '../lib/liturgical'
import { ScriptureRefs } from '../components/Devotional'
import { OrthodoxCross } from '../components/OrthodoxCross'
import { ShareButton } from '../components/ShareButton'
import { BackLink, Ornament, PageTitle, ProgressBar } from '../components/ui'
import { useLibrary } from '../data/context'
import type { Library } from '../data/model'
import { downloadText, formatMinutes, pageSpan, plural, readerHref } from '../lib/format'
import { inviteUrl, longDate, parseStart } from '../lib/invite'
import { notesMarkdown, useNotes, type NotesState } from '../lib/notes'
import { planStatus, today, type PlanStatus } from '../lib/plan'
import { clearRead, countRead, endPlan, isRead, setRead, startPlan, useProgress } from '../lib/progress'
import type { ReadingList, ResolvedReading } from '../types'
import { NotFound } from './NotFound'

export function ReadingListPage() {
  const { listId = '' } = useParams()
  const lib = useLibrary()
  const progress = useProgress()
  const notes = useNotes()
  const list = lib.readingList(listId)
  if (!list) return <NotFound />

  const readings = lib.resolve(list)
  const keys = readings.map((r) => r.key)
  const done = countRead(progress, keys)
  const complete = readings.length > 0 && done === readings.length
  const next = readings.find((r) => !isRead(progress, r.key))
  const minutes = readings.reduce((n, r) => n + r.minutes, 0)
  const hasNotes = keys.some((k) => notes[k])
  const plan = progress.plans[list.id]
  const status = plan
    ? planStatus({
        start: plan.start,
        on: today(),
        pace: list.pace ?? 'weekly',
        sectionSizes: list.sections.map((s) => s.readings.length),
        done,
      })
    : undefined

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 print:max-w-none print:p-0">
      <PageTitle>{list.title}</PageTitle>
      <BackLink to="/lists">All reading lists</BackLink>

      <header className="mt-6">
        <p className="hidden text-sm text-muted print:block">
          {lib.site.title}
          {lib.site.url && ` · ${new URL(lib.site.url).host}`}
        </p>
        <div
          className="relative overflow-hidden rounded-2xl px-6 py-8 text-[#f6ead0] shadow-lg sm:px-10 sm:py-10 print:bg-none! print:p-0 print:text-ink print:shadow-none"
          style={liturgicalGradient(list.color, 120)}
        >
          <OrthodoxCross
            variant="budded"
            className="absolute -top-4 right-4 h-48 text-[#e6c987]/15 sm:right-10 print:hidden"
          />
          <div className="relative">
            {list.audience && (
              <p className="text-xs font-semibold tracking-[0.2em] text-[#e6c987] uppercase print:text-muted">
                {list.audience}
              </p>
            )}
            <h1 className="mt-3 font-display text-5xl leading-tight font-semibold tracking-tight text-balance">
              {list.title}
            </h1>
            {list.subtitle && <p className="mt-2 font-serif text-xl italic opacity-85">{list.subtitle}</p>}
            <p className="mt-6 flex flex-wrap items-center gap-2 text-xs">
              {[list.level, listDuration(list), list.pace === 'daily' ? 'One section a day' : 'One section a week']
                .filter(Boolean)
                .map((chip) => (
                  <span key={chip} className="rounded-full bg-black/20 px-3 py-1 print:bg-transparent print:px-0">
                    {chip}
                  </span>
                ))}
              <span className="flex items-center gap-1.5 rounded-full bg-black/20 px-3 py-1 print:bg-transparent">
                <Clock className="size-3.5" /> {plural(readings.length, 'reading')}, about {formatMinutes(minutes)}
              </span>
            </p>
          </div>
        </div>
        {list.description && (
          <p className="mt-8 text-lg leading-relaxed text-pretty text-ink/80">{list.description}</p>
        )}
      </header>

      <InviteBanner list={list} planStart={plan?.start} />

      <div className="card mt-8 p-5 print:hidden">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="mb-2 text-sm font-medium">
              {complete ? 'You have finished this list. Glory to God for all things!' : 'Your progress'}
            </p>
            <ProgressBar done={done} total={readings.length} />
          </div>
          {readings.length > 0 && (
            <Link to={readerHref(next ?? readings[0], list.id)} className="btn-primary self-start sm:self-auto">
              {done === 0 ? 'Start' : complete ? 'Read again' : 'Continue'}
              <ArrowRight className="size-4" />
            </Link>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <button className="btn-ghost py-1.5" onClick={() => print()}>
            <Printer className="size-4" /> Print handout
          </button>
          {hasNotes && (
            <button className="btn-ghost py-1.5" onClick={() => exportNotes(lib, list, notes)}>
              <Download className="size-4" /> Export my notes
            </button>
          )}
          {done > 0 && <ResetButton onConfirm={() => clearRead(keys)} />}
        </div>
      </div>

      <PlanCard list={list} start={plan?.start} status={status} />

      <ol className="mt-14 space-y-14 print:mt-8 print:space-y-8">
        {list.sections.map((section, si) => (
          <li
            key={si}
            id={`section-${si + 1}`}
            className="scroll-mt-24 print:break-inside-avoid-page"
          >
            <Ornament>{section.title}</Ornament>
            {status && !status.finished && status.current === si && (
              <p className="mt-2 text-center print:hidden">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-3 py-0.5 text-xs font-medium text-gold">
                  <CalendarDays className="size-3.5" /> {list.pace === 'daily' ? 'Today' : 'This week'}
                </span>
              </p>
            )}
            {section.description && (
              <p className="mx-auto mt-3 max-w-2xl text-center font-serif text-lg text-pretty text-muted italic">
                {section.description}
              </p>
            )}
            <ScriptureRefs refs={section.scripture} className="mt-3 justify-center" />
            <ul className="mt-6 space-y-3">
              {readings
                .filter((r) => r.sectionIndex === si)
                .map((r) => (
                  <ReadingRow
                    key={r.index}
                    reading={r}
                    listId={list.id}
                    read={isRead(progress, r.key)}
                    upNext={r === next && done > 0}
                    hasNote={Boolean(notes[r.key])}
                  />
                ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  )
}

function ResetButton({ onConfirm }: { onConfirm: () => void }) {
  const [confirming, setConfirming] = useState(false)
  if (!confirming)
    return (
      <button className="btn ml-auto py-1.5 text-muted hover:text-ink" onClick={() => setConfirming(true)}>
        <RotateCcw className="size-4" /> Reset progress
      </button>
    )
  return (
    <span className="ml-auto flex items-center gap-2 text-sm">
      Clear progress for this list?
      <button
        className="btn bg-wine-soft py-1.5 text-wine"
        onClick={() => {
          onConfirm()
          setConfirming(false)
        }}
      >
        Clear
      </button>
      <button className="btn py-1.5 text-muted" onClick={() => setConfirming(false)}>
        Cancel
      </button>
    </span>
  )
}

function ReadingRow({
  reading: r,
  listId,
  read,
  upNext,
  hasNote,
}: {
  reading: ResolvedReading
  listId: string
  read: boolean
  upNext: boolean
  hasNote: boolean
}) {
  const lib = useLibrary()
  const author = lib.father(r.workData.author)
  const { chapterData: c } = r

  return (
    <li
      className={`card group relative flex gap-4 p-4 transition sm:p-5 print:break-inside-avoid print:border-0 print:p-0 print:shadow-none ${
        upNext ? 'border-gold/70 shadow-lg shadow-gold/10' : read ? '' : 'hover:border-gold/60'
      }`}
    >
      <button
        onClick={() => setRead(r.key, !read)}
        className={`mt-1 grid size-7 shrink-0 place-items-center rounded-full border-2 transition print:border ${
          read
            ? 'border-gold bg-gold text-white print:border-line print:bg-transparent dark:text-paper'
            : 'border-line hover:border-gold'
        }`}
        aria-label={read ? `Mark “${c.title}” as unread` : `Mark “${c.title}” as read`}
        aria-pressed={read}
      >
        {/* The printed handout is the same for everyone: always numbered, never ticked. */}
        {read && <Check className="size-4 print:hidden" strokeWidth={3} />}
        <span className={`text-xs text-muted tabular-nums ${read ? 'hidden print:inline' : ''}`}>{r.index + 1}</span>
      </button>

      <Link to={readerHref(r, listId)} className={`min-w-0 flex-1 ${read ? 'opacity-70 print:opacity-100' : ''}`}>
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
          <span>
            {author?.shortName ?? author?.name} · <span className="italic">{r.workData.title}</span>
          </span>
          {upNext && (
            <span className="rounded-full bg-gold-soft px-2 py-0.5 font-medium text-gold print:hidden">Up next</span>
          )}
        </p>
        <h3 className="mt-0.5 font-display text-xl leading-snug font-semibold text-balance group-hover:text-wine">
          {r.title ?? (
            <>
              <span className="text-gold lining-nums">{c.label}.</span> {c.title}
            </>
          )}
        </h3>
        {r.note && <p className="mt-2 text-sm leading-relaxed text-pretty text-ink/75">{r.note}</p>}
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          {c.sections && c.sections !== c.label && <span>{c.sections}</span>}
          <span>{pageSpan(r.startPage, r.endPage)}</span>
          <span className="flex items-center gap-1">
            <Clock className="size-3" /> {r.minutes} min
          </span>
          {r.questions?.length ? (
            <span className="print:hidden">{plural(r.questions.length, 'question')}</span>
          ) : null}
          {hasNote && (
            <span className="flex items-center gap-1 text-gold print:hidden">
              <NotebookPen className="size-3" /> your notes
            </span>
          )}
        </p>
        {/* The printed handout includes the questions and room to write. */}
        {r.questions?.length ? (
          <ol className="mt-3 hidden list-decimal space-y-1 pl-5 text-sm print:block">
            {r.questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        ) : null}
      </Link>
      <ArrowRight className="mt-1 hidden size-5 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-wine sm:block print:hidden" />
    </li>
  )
}

function exportNotes(lib: Library, list: ReadingList, notes: NotesState) {
  const readings = lib.resolve(list)
  const markdown = notesMarkdown(
    list.title,
    `My notes from ${lib.site.title}, ${new Date().toLocaleDateString()}`,
    list.sections.map((section, si) => ({
      heading: section.title,
      items: readings
        .filter((r) => r.sectionIndex === si && notes[r.key])
        .map((r) => ({
          title: `${r.chapterData.label}: ${r.chapterData.title}`,
          work: r.workData.title,
          questions: r.questions,
          note: notes[r.key],
        })),
    })),
  )
  downloadText(`${list.id}-notes.md`, markdown)
}

/** Follow the list on a schedule: one section per week (or day), from a chosen date. */
function PlanCard({ list, start, status }: { list: ReadingList; start?: string; status?: PlanStatus }) {
  const [date, setDate] = useState(today)
  const unit = list.pace === 'daily' ? 'day' : 'week'
  const [accent] = LITURGICAL[list.color ?? 'wine']

  if (!start || !status) {
    return (
      <div className="card mt-4 flex flex-col gap-3 p-5 sm:flex-row sm:flex-wrap sm:items-center print:hidden">
        <CalendarDays className="size-5 shrink-0 text-gold" />
        <p className="flex-1 text-sm">
          <span className="font-medium">Read it as a plan.</span>{' '}
          <span className="text-muted">
            One section a {unit}, {plural(list.sections.length, unit)} in all. We will show where you should be.
          </span>
        </p>
        <span className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="plan-start">
            Start date
          </label>
          <input
            id="plan-start"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm outline-none focus:border-gold"
          />
          <button className="btn-primary py-1.5" disabled={!date} onClick={() => startPlan(list.id, date)}>
            Start plan
          </button>
        </span>
        <p className="basis-full text-xs text-muted sm:pl-8">
          Reading with others? Start the plan, then share the invite so everyone follows the same{' '}
          {unit}. <Link to="/together" className="text-wine hover:underline">How to start a book club</Link>
        </p>
      </div>
    )
  }

  const started = longDate(start, false)
  const message = status.finished
    ? status.behind
      ? `The plan has ended, with ${plural(status.behind, 'reading')} still to read.`
      : 'You have completed the plan.'
    : status.behind
      ? `${plural(status.behind, 'reading')} behind. Take your time; read what you can.`
      : 'You are on track.'

  return (
    <div className="card mt-4 flex flex-col gap-3 overflow-hidden p-5 sm:flex-row sm:items-center print:hidden">
      <span
        className="grid size-12 shrink-0 place-items-center rounded-xl text-center text-[10px] leading-tight font-semibold tracking-wider text-[#f6ead0] uppercase"
        style={{ background: accent }}
      >
        {status.label.split(' ')[0]}
        <span className="block font-display text-xl tracking-normal lining-nums">{status.current + 1}</span>
      </span>
      <div className="flex-1 text-sm">
        <p className="font-medium">
          {status.finished ? 'Plan finished' : `${status.label} of ${list.sections.length}`}
          <span className="font-normal text-muted"> · started {started}</span>
        </p>
        <p className={status.behind ? 'text-wine' : 'text-muted'}>{message}</p>
      </div>
      {!status.finished && (
        <a
          href={`#/lists/${list.id}`}
          onClick={(e) => {
            e.preventDefault()
            document.getElementById(`section-${status.current + 1}`)?.scrollIntoView({ behavior: 'smooth' })
          }}
          className="btn-ghost py-1.5"
        >
          {list.pace === 'daily' ? "Today's reading" : "This week's reading"}
        </a>
      )}
      {!status.finished && (
        <ShareButton
          url={inviteUrl(location.href, list.id, start)}
          title={list.title}
          text={`Read “${list.title}” with me, one section a ${unit}, starting ${longDate(start, false)}.`}
        />
      )}
      <button className="btn py-1.5 text-muted hover:text-ink" onClick={() => endPlan(list.id)}>
        End plan
      </button>
    </div>
  )
}

/** Shown when the list was opened from a group invitation (…?start=YYYY-MM-DD). */
function InviteBanner({ list, planStart }: { list: ReadingList; planStart?: string }) {
  const [params, setParams] = useSearchParams()
  const start = parseStart(params.get('start'))
  if (!start || start === planStart) return null
  const dismiss = () => setParams({}, { replace: true })
  const unit = list.pace === 'daily' ? 'day' : 'week'

  return (
    <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-gold/50 bg-gold-soft/50 p-5 sm:flex-row sm:items-center print:hidden">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gold text-white dark:text-paper">
        <Users className="size-5" />
      </span>
      <div className="flex-1">
        <p className="eyebrow">You are invited to read together</p>
        <p className="mt-1 text-sm">
          Your group begins on <strong>{longDate(start)}</strong>, one section a {unit}.{' '}
          {planStart
            ? `You already follow this list from ${longDate(planStart, false)}; switch to the group's date?`
            : 'Join the plan to see where the group is up to each ' + unit + '.'}
        </p>
      </div>
      <span className="flex gap-2">
        <button
          className="btn-primary py-1.5"
          onClick={() => {
            startPlan(list.id, start)
            dismiss()
          }}
        >
          {planStart ? 'Use this date' : 'Join the plan'}
        </button>
        <button className="btn py-1.5 text-muted hover:text-ink" onClick={dismiss}>
          Not now
        </button>
      </span>
    </div>
  )
}
