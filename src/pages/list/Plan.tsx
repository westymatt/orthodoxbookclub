import { CalendarDays, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ShareButton } from '../../components/ShareButton'
import { longDate, plural } from '../../lib/format'
import { inviteUrl, parseStart } from '../../lib/invite'
import { LITURGICAL } from '../../lib/liturgical'
import { today, type PlanStatus } from '../../lib/plan'
import { endPlan, startPlan } from '../../lib/progress'
import type { ReadingList } from '../../types'

/** Follow the list on a schedule: one section per week (or day), from a chosen date. */
export function PlanCard({
  list,
  start,
  status,
  shareable,
}: {
  list: ReadingList
  start?: string
  status?: PlanStatus
  /** Curated lists can be shared as group invitations; a custom list lives only in this browser. */
  shareable: boolean
}) {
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
        {shareable && (
        <p className="basis-full text-xs text-muted sm:pl-8">
          Reading with others? Start the plan, then share the invite so everyone follows the same{' '}
          {unit}. <Link to="/together" className="text-wine hover:underline">How to start a book club</Link>
        </p>
        )}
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
      {shareable && !status.finished && (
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
export function InviteBanner({ list, planStart }: { list: ReadingList; planStart?: string }) {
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
