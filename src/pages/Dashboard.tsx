import { AlertTriangle, ArrowRight, Check, Download, NotebookPen, Pencil, UserRound } from 'lucide-react'
import { Fragment, useState } from 'react'
import { Link } from 'react-router'
import { BookCover, ReadingListCard } from '../components/Cards'
import { SaveButton } from '../components/Shelf'
import { Today } from '../components/Today'
import { PageTitle, ProgressBar, SectionHeading } from '../components/ui'
import { useLibrary } from '../data/context'
import { useLists } from '../data/lists'
import { readingKey } from '../data/model'
import { downloadText, formatMinutes, longDate, plural, readerHref, shortDate } from '../lib/format'
import { notesMarkdown, useNotes } from '../lib/notes'
import { today } from '../lib/plan'
import { backupDue, nextNameDay, profileLine, STAGES, useProfile, whenIn } from '../lib/profile'
import { countRead, isRead, useProgress } from '../lib/progress'
import { useShelf } from '../lib/shelf'
import { calendarGrid, dailyTotals, HEAT_LEGEND, heatLevel, streak, weekMinutes, weekStart, type Day } from '../lib/stats'
import type { ReadingList } from '../types'

const WEEKS = 16

/** The reader's own page: how their reading is going, what is next, and everything they have kept. */
export function Dashboard() {
  const progress = useProgress()
  const notes = useNotes()
  const days = dailyTotals(progress.activity, progress.read)
  const thisWeekStart = weekStart(today())
  const finishedThisWeek = Object.values(progress.read).filter((at) => today(new Date(at)) >= thisWeekStart).length

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <PageTitle>My reading</PageTitle>
      <Greeting />

      <dl className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <GoalTile minutes={weekMinutes(days)} />
        <StatTile
          label="Day streak"
          value={streak(days)}
          note={streak(days) ? 'days in a row with some reading' : 'Read today to begin a streak'}
        />
        <StatTile
          label="Readings finished"
          value={Object.keys(progress.read).length}
          note={`${finishedThisWeek} this week`}
        />
        <StatTile label="Notes written" value={Object.keys(notes).length} note="kept with each reading" />
      </dl>

      <BackupReminder hasData={Object.keys(progress.read).length > 0 || Object.keys(notes).length > 0} />

      <Today className="mt-8" />

      <ReadingCalendar days={days} />
      <Lists />
      <Shelf />
      <FinishedAndNotes />
    </div>
  )
}

function Greeting() {
  const lib = useLibrary()
  const profile = useProfile()
  // The time of day when the page opened: it should not change as the page re-renders.
  const [hour] = useState(() => new Date().getHours())
  const time = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const name = profile.name.trim()
  const stage = STAGES.find((s) => s.id === profile.stage)?.label
  const details = [profile.patron.trim() && `Patron: ${profile.patron.trim()}`, stage, profile.parish.trim()].filter(Boolean)
  const saint = profile.patronId ? lib.saint(profile.patronId) : undefined
  const nameDay = saint && nextNameDay(saint.feast)
  // When the patron's own writings are in the library, the name day links to them.
  const patronWork = saint?.fatherId && lib.works.find((w) => w.author === saint.fatherId)

  return (
    <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="eyebrow">My reading · {longDate(today())}</p>
        <h1 className="mt-3 font-display text-5xl font-semibold tracking-tight text-balance sm:text-6xl">
          {time}
          {name && `, ${name}`}
        </h1>
        {details.length > 0 && <p className="mt-2 text-muted">{details.join(' · ')}</p>}
        {nameDay && nameDay.days <= 30 && (
          <p className="mt-2 text-sm text-gold">
            {nameDay.days === 0 ? 'Today is your name day. Many years!' : `Your name day is ${whenIn(nameDay.days)}`}
            {patronWork && (
              <>
                {' · '}
                <Link to={`/library/${patronWork.id}`} className="underline-offset-2 hover:underline">
                  read {lib.father(saint.fatherId!)?.shortName ?? 'your patron'}
                </Link>
              </>
            )}
          </p>
        )}
      </div>
      {name ? (
        <Link to="/me/profile" className="btn-ghost self-start sm:self-auto">
          <Pencil className="size-4" /> Edit profile
        </Link>
      ) : (
        <Link
          to="/me/profile"
          className="card group flex max-w-sm items-center gap-4 border-gold/40 bg-gold-soft/40 p-4 transition hover:bg-gold-soft/70"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold text-white dark:text-paper">
            <UserRound className="size-5" />
          </span>
          <span className="text-sm">
            <span className="block font-medium">Make this page yours</span>
            <span className="text-muted">Add your name, parish and a weekly goal. It stays on this device.</span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-gold transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </header>
  )
}

/** A quiet nudge to download a backup, once there is something worth keeping. */
function BackupReminder({ hasData }: { hasData: boolean }) {
  const profile = useProfile()
  if (!hasData || !backupDue(profile)) return null
  return (
    <p className="mt-4 flex items-center gap-2 text-sm text-muted">
      <AlertTriangle className="size-4 shrink-0 text-gold" />
      Your reading is saved only in this browser.
      <Link to="/me/profile?section=data" className="text-wine hover:underline">
        {profile.lastBackup ? 'Make a fresh backup' : 'Make a backup'}
      </Link>
    </p>
  )
}

/* ---------- headline numbers ---------- */

function StatTile({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div className="card px-5 py-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-3xl font-semibold tabular-nums">{value.toLocaleString()}</dd>
      <dd className="mt-1 text-xs text-muted">{note}</dd>
    </div>
  )
}

/** This week's minutes against the profile's goal, as a meter. */
function GoalTile({ minutes }: { minutes: number }) {
  const goal = useProfile().goalMinutes
  const pct = Math.min(100, Math.round((minutes / goal) * 100))
  return (
    <div className="card px-5 py-4">
      <dt className="text-sm text-muted">This week</dt>
      <dd className="mt-1 text-3xl font-semibold tabular-nums">
        {minutes} <span className="text-base font-normal text-muted">min</span>
      </dd>
      <dd className="mt-2">
        <div
          className="h-2 overflow-hidden rounded-full bg-gold-soft"
          role="meter"
          aria-label="Weekly reading goal"
          aria-valuenow={minutes}
          aria-valuemin={0}
          aria-valuemax={goal}
        >
          <div className="h-full rounded-full bg-gold transition-[width] duration-500" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1.5 flex justify-between text-xs text-muted">
          <span>{minutes >= goal ? 'Goal reached' : `${pct}% of goal`}</span>
          <Link to="/me/profile" className="hover:text-ink">
            {formatMinutes(goal)} goal
          </Link>
        </p>
      </dd>
    </div>
  )
}

/* ---------- reading calendar ---------- */

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const heat = (level: number) => (level ? `var(--heat-${level})` : 'var(--surface-2)')

function describe(day: Day): string {
  const parts = [`${Math.round(day.minutes)} min read`]
  if (day.finished) parts.push(`${plural(day.finished, 'reading')} finished`)
  return `${longDate(day.date)}: ${parts.join(', ')}`
}

/** One square per day for the last 16 weeks, shaded by minutes read. */
function ReadingCalendar({ days }: { days: Map<string, Day> }) {
  const grid = calendarGrid(days, WEEKS)
  const [hovered, setHovered] = useState<Day | null>(null)
  const shown = hovered ?? days.get(today()) ?? { date: today(), minutes: 0, finished: 0 }

  return (
    <section className="mt-14">
      <SectionHeading title="Your reading, day by day" />
      <div className="card mt-6 p-4 sm:p-6">
        {/* Weeks run left to right, days top to bottom; the squares grow to fill the card. */}
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <div
          className="grid max-w-3xl flex-1 gap-[2px] sm:gap-1"
          style={{ gridTemplateColumns: `auto repeat(${WEEKS}, minmax(0, 1fr))` }}
          onPointerLeave={() => setHovered(null)}
          aria-hidden
        >
          {WEEKDAYS.map((name, d) => (
            <Fragment key={name}>
              <span className="flex items-center pr-2 text-[10px] leading-none text-muted">{d % 2 ? name : ''}</span>
              {grid.map((week, w) => {
                const day = week[d]
                return day ? (
                  <span
                    key={w}
                    className={`aspect-square rounded-[4px] ${day === hovered ? 'ring-2 ring-ink/60' : ''}`}
                    style={{ background: heat(heatLevel(day)) }}
                    onPointerEnter={() => setHovered(day)}
                  />
                ) : (
                  <span key={w} />
                )
              })}
            </Fragment>
          ))}
        </div>
        <Totals weeks={grid} />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
          <p aria-live="polite" className="min-h-4 text-ink">
            {describe(shown)}
          </p>
          <p className="flex items-center gap-1.5">
            Less
            {HEAT_LEGEND.map((label, level) => (
              <span
                key={label}
                title={label}
                className="size-3 rounded-[3px]"
                style={{ background: heat(level) }}
              />
            ))}
            More
          </p>
        </div>

        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-xs text-muted hover:text-ink">Show as a table</summary>
          <table className="mt-3 w-full max-w-md text-left">
            <thead className="text-xs text-muted">
              <tr>
                <th className="py-1 font-medium">Week beginning</th>
                <th className="py-1 text-right font-medium">Minutes</th>
                <th className="py-1 text-right font-medium">Readings finished</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {[...grid].reverse().map((week) => {
                const list = week.filter((d): d is Day => d !== null)
                return (
                  <tr key={list[0].date} className="border-t border-line/70">
                    <td className="py-1">{shortDate(list[0].date)}</td>
                    <td className="py-1 text-right">{Math.round(list.reduce((n, d) => n + d.minutes, 0))}</td>
                    <td className="py-1 text-right">{list.reduce((n, d) => n + d.finished, 0)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </details>
      </div>
      <p className="mt-2 text-xs text-muted">
        Time counts while a reading is open and you are reading it. Nothing leaves this browser.
      </p>
    </section>
  )
}

/** Totals for the weeks shown in the calendar. */
function Totals({ weeks }: { weeks: (Day | null)[][] }) {
  const days = weeks.flat().filter((d): d is Day => d !== null)
  const minutes = days.reduce((n, d) => n + d.minutes, 0)
  const best = Math.max(0, ...weeks.map((w) => w.reduce((n, d) => n + (d?.minutes ?? 0), 0)))
  const rows = [
    ['Time reading', formatMinutes(Math.round(minutes))],
    ['Days with reading', String(days.filter((d) => heatLevel(d) > 0).length)],
    ['Readings finished', String(days.reduce((n, d) => n + d.finished, 0))],
    ['Best week', formatMinutes(Math.round(best))],
  ]
  return (
    <dl className="grid shrink-0 grid-cols-2 gap-x-6 gap-y-4 text-sm lg:w-52 lg:grid-cols-1 lg:border-l lg:border-line lg:pl-8">
      <p className="col-span-full text-xs text-muted">Last {WEEKS} weeks</p>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs text-muted">{label}</dt>
          <dd className="text-xl font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/* ---------- lists ---------- */

function Lists() {
  const lib = useLibrary()
  const { mine, curated } = useLists()
  const progress = useProgress()
  const { stage } = useProfile()

  const done = (l: ReadingList) => countRead(progress, lib.resolve(l).map((r) => r.key))
  const started = curated.filter((l) => done(l) > 0 || progress.plans[l.id])
  const suggested = curated
    .filter((l) => !started.includes(l) && (!stage || !l.stages || l.stages.includes(stage)))
    .slice(0, 3)

  return (
    <>
      <section className="mt-14">
        <SectionHeading title="My lists" to="/lists" linkLabel="New list" />
        {mine.length ? (
          <ListGrid lists={mine} />
        ) : (
          <p className="mt-4 text-muted">
            Lists you make yourself appear here. Use <em>Add to list</em> beside any chapter in the{' '}
            <Link to="/library" className="text-wine hover:underline">
              library
            </Link>
            .
          </p>
        )}
      </section>

      {started.length > 0 && (
        <section className="mt-14">
          <SectionHeading title="Lists in progress" to="/lists" linkLabel="All lists" />
          <ListGrid lists={started} />
        </section>
      )}

      {suggested.length > 0 && (
        <section className="mt-14">
          <SectionHeading title={stage ? 'Suggested for you' : 'Where to begin'} to="/lists" linkLabel="All lists" />
          {!stage && (
            <p className="mt-3 text-sm text-muted">
              <Link to="/me/profile" className="text-wine hover:underline">
                Tell us where you are in the faith
              </Link>{' '}
              for suggestions that fit.
            </p>
          )}
          <ListGrid lists={suggested} />
        </section>
      )}
    </>
  )
}

function ListGrid({ lists }: { lists: ReadingList[] }) {
  return (
    <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {lists.map((l) => (
        <ReadingListCard key={l.id} list={l} />
      ))}
    </div>
  )
}

/* ---------- saved books ---------- */

function Shelf() {
  const lib = useLibrary()
  const progress = useProgress()
  const { saved } = useShelf()
  const works = Object.entries(saved)
    .sort(([, a], [, b]) => b.localeCompare(a))
    .flatMap(([id]) => lib.work(id) ?? [])

  return (
    <section className="mt-14">
      <SectionHeading title="My shelf" to="/library" linkLabel="Library" />
      {works.length ? (
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {works.map((work) => {
            const keys = work.chapters.map((c) => readingKey(work.id, c.id))
            const next = work.chapters.find((c) => !isRead(progress, readingKey(work.id, c.id))) ?? work.chapters[0]
            return (
              <li key={work.id} className="card flex gap-5 p-5">
                <Link to={`/library/${work.id}`}>
                  <BookCover work={work} />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link to={`/library/${work.id}`} className="font-display text-xl font-semibold hover:text-wine">
                    {work.title}
                  </Link>
                  <p className="text-xs text-muted">{lib.father(work.author)?.name}</p>
                  <ProgressBar done={countRead(progress, keys)} total={keys.length} className="mt-auto pt-3" />
                  <div className="mt-2 flex items-center justify-between gap-2">
                    {next && (
                      <Link
                        to={readerHref({ work: work.id, chapter: next.id })}
                        className="flex min-w-0 items-center gap-1 text-sm text-wine hover:underline"
                      >
                        <span className="truncate">
                          {next.label}: {next.title}
                        </span>
                        <ArrowRight className="size-3.5 shrink-0" />
                      </Link>
                    )}
                    <SaveButton workId={work.id} iconOnly className="btn py-1 text-muted hover:text-ink" />
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="mt-4 text-muted">
          Books you save from the{' '}
          <Link to="/library" className="text-wine hover:underline">
            library
          </Link>{' '}
          (with their bookmark) are kept here, with your progress through each.
        </p>
      )}
    </section>
  )
}

/* ---------- finished readings and notes ---------- */

function FinishedAndNotes() {
  const lib = useLibrary()
  const progress = useProgress()
  const notes = useNotes()
  const profile = useProfile()

  const chapters = new Map(
    lib.works.flatMap((work) => work.chapters.map((chapter) => [readingKey(work.id, chapter.id), { work, chapter }])),
  )
  const finished = Object.entries(progress.read)
    .sort(([, a], [, b]) => b.localeCompare(a))
    .slice(0, 8)
    .flatMap(([key, at]) => {
      const c = chapters.get(key)
      return c ? [{ key, at, ...c }] : []
    })
  const noted = [...chapters].filter(([key]) => notes[key]).map(([key, c]) => ({ key, ...c, note: notes[key] }))

  const exportAll = () =>
    downloadText(
      'my-notes.md',
      notesMarkdown(
        'My notes',
        [profileLine(profile), lib.site.title, new Date().toLocaleDateString()].filter(Boolean).join(' · '),
        lib.works.map((work) => ({
          heading: work.title,
          items: noted
            .filter((n) => n.work === work)
            .map((n) => ({ title: `${n.chapter.label}: ${n.chapter.title}`, work: work.title, note: n.note })),
        })),
      ),
    )

  return (
    <div className="mt-14 grid gap-12 lg:grid-cols-[1fr_1.3fr]">
      <section>
        <SectionHeading title="Recently finished" />
        {finished.length ? (
          <ul className="mt-4 divide-y divide-line/70">
            {finished.map((f) => (
              <li key={f.key}>
                <Link to={readerHref({ work: f.work.id, chapter: f.chapter.id })} className="group flex items-center gap-3 py-3">
                  <Check className="size-4 shrink-0 text-gold" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-lg font-semibold group-hover:text-wine">
                      {f.chapter.title}
                    </span>
                    <span className="block text-xs text-muted italic">{f.work.title}</span>
                  </span>
                  <time className="shrink-0 text-xs text-muted" dateTime={f.at}>
                    {shortDate(f.at)}
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-muted">Readings you mark as read will appear here.</p>
        )}
      </section>

      <section>
        <div className="flex items-end justify-between gap-4 border-b border-line pb-3">
          <h2 className="font-display text-3xl font-semibold">Your notes</h2>
          {noted.length > 0 && (
            <button className="btn-ghost py-1.5" onClick={exportAll}>
              <Download className="size-4" /> Export all
            </button>
          )}
        </div>
        {noted.length ? (
          <ul className="mt-4 space-y-3">
            {noted.map((n) => (
              <li key={n.key}>
                <Link
                  to={readerHref({ work: n.work.id, chapter: n.chapter.id })}
                  className="card group block p-4 transition hover:border-gold/60"
                >
                  <p className="flex items-center gap-2 text-xs text-muted">
                    <NotebookPen className="size-3.5 text-gold" />
                    <span className="italic">{n.work.title}</span> · {n.chapter.label}
                  </p>
                  <p className="mt-1 font-display text-lg font-semibold group-hover:text-wine">{n.chapter.title}</p>
                  <p className="mt-1 line-clamp-3 font-serif leading-relaxed whitespace-pre-line text-ink/80">
                    {n.note}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-muted">Notes you write beneath a reading will be gathered here.</p>
        )}
      </section>
    </div>
  )
}
