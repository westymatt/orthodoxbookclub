import { ArrowRight, CalendarDays, Clock, Download, Pencil, Printer, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ScriptureRefs } from '../components/Devotional'
import { OrthodoxCross } from '../components/OrthodoxCross'
import { BackLink, ConfirmButton, Ornament, PageTitle, ProgressBar } from '../components/ui'
import { useLibrary } from '../data/context'
import { useLists } from '../data/lists'
import type { Library } from '../data/model'
import { downloadText, formatMinutes, plural, readerHref } from '../lib/format'
import { listDuration, liturgicalGradient } from '../lib/liturgical'
import { notesMarkdown, useNotes, type NotesState } from '../lib/notes'
import { listPlanStatus } from '../lib/plan'
import { profileLine, useProfile } from '../lib/profile'
import { clearRead, countRead, isRead, useProgress } from '../lib/progress'
import { isCustomList, useShelf } from '../lib/shelf'
import type { ReadingList } from '../types'
import { EditBar } from './list/EditBar'
import { InviteBanner, PlanCard } from './list/Plan'
import { ReadingRow } from './list/ReadingRow'
import { NotFound } from './NotFound'

export function ReadingListPage() {
  const { listId = '' } = useParams()
  const lib = useLibrary()
  const list = useLists().get(listId)
  const custom = useShelf().lists.find((l) => l.id === listId)
  const progress = useProgress()
  const notes = useNotes()
  const profile = useProfile()
  // A new, empty list opens ready to edit.
  const [editing, setEditing] = useState(() => Boolean(custom && !custom.readings.length))
  if (!list) return <NotFound />

  const readings = lib.resolve(list)
  const keys = readings.map((r) => r.key)
  const done = countRead(progress, keys)
  const complete = readings.length > 0 && done === readings.length
  const next = readings.find((r) => !isRead(progress, r.key))
  const minutes = readings.reduce((n, r) => n + r.minutes, 0)
  const hasNotes = keys.some((k) => notes[k])
  const plan = progress.plans[list.id]
  const status = plan && readings.length ? listPlanStatus(list, plan.start, done) : undefined

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 print:max-w-none print:p-0">
      <PageTitle>{list.title}</PageTitle>
      <BackLink to="/lists">All reading lists</BackLink>

      <header className="mt-6">
        <p className="hidden text-sm text-muted print:block">
          {[lib.site.title, lib.site.url && new URL(lib.site.url).host, profileLine(profile)].filter(Boolean).join(' · ')}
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

      {!isCustomList(list.id) && <InviteBanner list={list} planStart={plan?.start} />}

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
          {custom && (
            <button className="btn-ghost py-1.5" onClick={() => setEditing(!editing)} aria-pressed={editing}>
              <Pencil className="size-4" /> {editing ? 'Done editing' : 'Edit list'}
            </button>
          )}
          <button className="btn-ghost py-1.5" onClick={() => print()}>
            <Printer className="size-4" /> Print handout
          </button>
          {hasNotes && (
            <button
              className="btn-ghost py-1.5"
              onClick={() => exportNotes(lib, list, notes, profileLine(profile))}
            >
              <Download className="size-4" /> Export my notes
            </button>
          )}
          {done > 0 && (
            <ConfirmButton
              className="ml-auto"
              question="Clear progress for this list?"
              action="Clear"
              onConfirm={() => clearRead(keys)}
            >
              <RotateCcw className="size-4" /> Reset progress
            </ConfirmButton>
          )}
        </div>
      </div>

      {custom && editing && <EditBar list={custom} />}
      {readings.length > 0 && (
        <PlanCard list={list} start={plan?.start} status={status} shareable={!custom} />
      )}

      {custom && !readings.length && (
        <p className="mt-14 text-center text-muted">
          This list is empty. Open any work in the{' '}
          <Link to="/library" className="text-wine hover:underline">
            library
          </Link>{' '}
          and use the <em>Add to list</em> button beside a chapter.
        </p>
      )}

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
                    editing={editing}
                    last={r.index === readings.length - 1}
                  />
                ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  )
}

function exportNotes(lib: Library, list: ReadingList, notes: NotesState, byline: string) {
  const readings = lib.resolve(list)
  const markdown = notesMarkdown(
    list.title,
    [byline || 'My notes', lib.site.title, new Date().toLocaleDateString()].join(' · '),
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
