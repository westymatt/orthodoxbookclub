import { AlertTriangle, Check, Download, Trash2, Upload } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { ProfileCard } from '../components/ProfileCard'
import { BackLink, ConfirmButton, Field, PageHeader, PageTitle, SectionHeading } from '../components/ui'
import { useLibrary } from '../data/context'
import { checkBackup, clearData, createBackup, restoreBackup, type Backup } from '../lib/backup'
import { downloadText, formatMinutes, longDate, plural, shortDate } from '../lib/format'
import { today } from '../lib/plan'
import {
  backupDue,
  GOALS,
  markBackedUp,
  matchSaint,
  nextNameDay,
  STAGES,
  updateProfile,
  useProfile,
  whenIn,
  type Profile as ProfileData,
} from '../lib/profile'
import { useProgress } from '../lib/progress'
import { dailyTotals, weekMinutes } from '../lib/stats'

const SECTIONS = [
  { id: 'about', label: 'Your details' },
  { id: 'path', label: 'Your path' },
  { id: 'rhythm', label: 'Your rhythm' },
  { id: 'data', label: 'Your data' },
] as const

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

export function Profile() {
  const profile = useProfile()
  const saved = useSavedFlash(profile)
  const [params] = useSearchParams()
  const section = params.get('section')

  // "/me/profile?section=data" (from the dashboard's backup reminder) opens at that section.
  useEffect(() => {
    if (section) scrollTo(section)
  }, [section])

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <PageTitle>Profile</PageTitle>
      <BackLink to="/me">My reading</BackLink>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <PageHeader eyebrow="Profile" title="About you">
          Everything here is optional, saves as you type, and stays in this browser. It personalises your dashboard,
          suggests reading lists, and puts your name on handouts and exported notes.
        </PageHeader>
        <p
          aria-live="polite"
          className={`flex items-center gap-1.5 rounded-full bg-gold-soft px-3 py-1 text-sm text-gold transition-opacity duration-300 ${
            saved ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {saved && (
            <>
              <Check className="size-4" /> Saved
            </>
          )}
        </p>
      </div>

      <div className="mt-10">
        <ProfileCard profile={profile} />
      </div>

      <div className="mt-12 lg:grid lg:grid-cols-[10rem_1fr] lg:gap-10">
        <nav aria-label="Profile sections" className="hidden lg:block">
          <ul className="sticky top-24 space-y-1 text-sm">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => scrollTo(s.id)}
                  className="w-full rounded-lg px-3 py-1.5 text-left text-muted transition hover:bg-gold-soft/50 hover:text-ink"
                >
                  {s.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 space-y-14">
          <Section id="about" title="Your details">
            <AboutFields profile={profile} />
          </Section>
          <Section id="path" title="Where are you on the way?">
            <StagePicker profile={profile} />
          </Section>
          <Section id="rhythm" title="Weekly reading goal">
            <GoalPicker profile={profile} />
          </Section>
          <Section id="data" title="Your data">
            <BackupSection profile={profile} />
          </Section>
        </div>
      </div>
    </div>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <SectionHeading title={title} />
      <div className="mt-6">{children}</div>
    </section>
  )
}

/** True for a moment after the profile changes, to confirm that it saved. */
function useSavedFlash(value: unknown): boolean {
  const [saved, setSaved] = useState(false)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    setSaved(true)
    const t = setTimeout(() => setSaved(false), 1500)
    return () => clearTimeout(t)
  }, [value])
  return saved
}

function AboutFields({ profile }: { profile: ProfileData }) {
  const lib = useLibrary()
  const saint = profile.patronId ? lib.saint(profile.patronId) : undefined
  const nameDay = saint && nextNameDay(saint.feast)

  return (
    <div className="card grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
      <Field label="Your name" value={profile.name} onChange={(name) => updateProfile({ name })} placeholder="e.g. Anna" />
      <div>
        <Field
          label="Patron saint"
          value={profile.patron}
          onChange={(patron) => updateProfile({ patron, patronId: matchSaint(lib.saints, patron)?.id ?? null })}
          placeholder="e.g. St. Nicholas of Myra"
          list="saints"
          hint={
            nameDay ? (
              <>
                Feast day {longDate(nameDay.date, false)} ·{' '}
                {nameDay.days === 0 ? 'today is your name day!' : `name day ${whenIn(nameDay.days)}`}
              </>
            ) : lib.saints.length > 0 ? (
              'Choose from the list to see your name day; any saint may be typed in.'
            ) : undefined
          }
        />
        <datalist id="saints">
          {lib.saints.map((s) => (
            <option key={s.id} value={s.name} />
          ))}
        </datalist>
      </div>
      <Field
        label="Parish"
        value={profile.parish}
        onChange={(parish) => updateProfile({ parish })}
        placeholder="e.g. St. John the Baptist"
      />
      <Field
        label="Catechist or priest"
        value={profile.catechist}
        onChange={(catechist) => updateProfile({ catechist })}
        placeholder="e.g. Fr. Peter"
      />
    </div>
  )
}

function StagePicker({ profile }: { profile: ProfileData }) {
  const lib = useLibrary()
  // The same rule the dashboard uses: lists with no stages suit everyone.
  const suggested = (stage: string) =>
    lib.readingLists.filter((l) => !l.stages || l.stages.some((s) => s === stage)).length

  return (
    <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Where you are in the faith">
      {STAGES.map((s, i) => {
        const on = profile.stage === s.id
        return (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => updateProfile({ stage: on ? null : s.id })}
            className={`card relative flex flex-col p-5 text-left transition ${on ? 'border-gold ring-1 ring-gold' : 'hover:border-gold/60'}`}
          >
            {on && <Check className="absolute top-4 right-4 size-4 text-gold" />}
            <span className="eyebrow">Step {i + 1}</span>
            <span className="mt-1 block font-display text-xl font-semibold">{s.label}</span>
            <span className="mt-1 block text-sm text-muted">{s.text}</span>
            <span className="mt-auto pt-3 text-xs text-gold">{plural(suggested(s.id), 'list')} suggested</span>
          </button>
        )
      })}
    </div>
  )
}

function GoalPicker({ profile }: { profile: ProfileData }) {
  const progress = useProgress()
  const thisWeek = weekMinutes(dailyTotals(progress.activity, progress.read))
  const goal = profile.goalMinutes

  return (
    <>
      <p className="text-sm text-muted">
        Time spent in the reader counts toward it. Slow, attentive reading is the aim, not speed.
      </p>
      <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label="Minutes a week">
        {GOALS.map((g) => (
          <button
            key={g}
            type="button"
            role="radio"
            aria-checked={goal === g}
            onClick={() => updateProfile({ goalMinutes: g })}
            className={`rounded-full border px-4 py-2 text-sm transition ${
              goal === g
                ? 'border-wine bg-wine text-white dark:text-paper'
                : 'border-line bg-surface text-muted hover:text-ink'
            }`}
          >
            {formatMinutes(g)} a week
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm">
        About <strong>{Math.round(goal / 7)} min a day</strong>
        <span className="text-muted">
          {' '}
          · {thisWeek} min so far this week{thisWeek >= goal && ', goal reached'}
        </span>
      </p>
    </>
  )
}

function BackupSection({ profile }: { profile: ProfileData }) {
  const input = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Backup | null>(null)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const onFile = async (file: File) => {
    setMessage(null)
    try {
      const parsed: unknown = JSON.parse(await file.text())
      const error = checkBackup(parsed)
      if (error) setMessage({ ok: false, text: error })
      else setPending(parsed as Backup)
    } catch {
      setMessage({ ok: false, text: 'This file could not be read.' })
    }
  }

  const restore = () => {
    if (!pending) return
    restoreBackup(pending)
    // The stores read storage at start-up; a reload is the simplest way to pick everything up.
    location.reload()
  }

  return (
    <>
      <p className="text-sm text-muted">
        Everything is kept in this browser only. Clearing site data, or switching device, loses it unless you keep a
        backup.
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="card p-6">
          <h3 className="font-display text-xl font-semibold">Save a backup</h3>
          <p className="mt-1 text-sm text-muted">
            Download a small file with your progress, plans, notes and settings.
          </p>
          <button
            className="btn-primary mt-4"
            onClick={() => {
              // Record the date first, so the file carries it too.
              markBackedUp()
              downloadText(`orthodox-book-club-backup-${today()}.json`, JSON.stringify(createBackup(), null, 2), 'application/json')
            }}
          >
            <Download className="size-4" /> Download backup
          </button>
          {backupDue(profile) ? (
            <p className="mt-3 flex items-center gap-1.5 text-sm text-gold">
              <AlertTriangle className="size-4 shrink-0" />
              {profile.lastBackup ? `Last backup ${shortDate(profile.lastBackup)}: time for a new one.` : 'No backup yet.'}
            </p>
          ) : (
            profile.lastBackup && <p className="mt-3 text-sm text-muted">Last backup {shortDate(profile.lastBackup)}.</p>
          )}
        </div>
        <div className="card p-6">
          <h3 className="font-display text-xl font-semibold">Restore a backup</h3>
          <p className="mt-1 text-sm text-muted">This replaces what is stored in this browser.</p>
          <input
            ref={input}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void onFile(file)
              e.target.value = ''
            }}
          />
          {pending ? (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <span>
                Restore the backup from{' '}
                <strong>{shortDate(pending.created)}</strong> (
                {plural(Object.keys(pending.data).length, 'item')})?
              </span>
              <button className="btn bg-wine-soft py-1.5 text-wine" onClick={restore}>
                Restore
              </button>
              <button className="btn py-1.5 text-muted" onClick={() => setPending(null)}>
                Cancel
              </button>
            </div>
          ) : (
            <button className="btn-ghost mt-4" onClick={() => input.current?.click()}>
              <Upload className="size-4" /> Choose a backup file
            </button>
          )}
          {message && (
            <p className={`mt-3 text-sm ${message.ok ? 'text-gold' : 'text-wine'}`} role="alert">
              {message.text}
            </p>
          )}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-wine/30 p-5">
        <div className="text-sm">
          <p className="font-medium text-wine">Erase everything</p>
          <p className="text-muted">Your profile, progress, lists and notes, from this browser. Nothing is uploaded.</p>
        </div>
        <ConfirmButton
          question="Erase your profile, progress, lists and notes from this browser?"
          action="Erase everything"
          onConfirm={() => {
            clearData()
            location.reload()
          }}
        >
          <Trash2 className="size-4" /> Erase all my data
        </ConfirmButton>
      </div>
    </>
  )
}
