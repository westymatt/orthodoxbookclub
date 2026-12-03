import { Check, Download, Upload, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { BackLink, ConfirmButton, Field, PageHeader, PageTitle, SectionHeading } from '../components/ui'
import { checkBackup, clearData, createBackup, restoreBackup, type Backup } from '../lib/backup'
import { downloadText, formatMinutes, plural, shortDate } from '../lib/format'
import { today } from '../lib/plan'
import { GOALS, STAGES, updateProfile, useProfile } from '../lib/profile'

export function Profile() {
  const profile = useProfile()

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <PageTitle>Profile</PageTitle>
      <BackLink to="/me">My reading</BackLink>
      <div className="mt-6">
        <PageHeader eyebrow="Profile" title="About you">
          Everything here is optional, saves as you type, and stays in this browser. It personalises your dashboard,
          suggests reading lists, and puts your name on handouts and exported notes.
        </PageHeader>
      </div>

      <section className="card mt-10 grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
        <Field
          label="Your name"
          value={profile.name}
          onChange={(name) => updateProfile({ name })}
          placeholder="e.g. Anna"
        />
        <Field
          label="Patron saint"
          value={profile.patron}
          onChange={(patron) => updateProfile({ patron })}
          placeholder="e.g. St. Nicholas"
        />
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
      </section>

      <section className="mt-10">
        <SectionHeading title="Where are you on the way?" />
        <div className="mt-5 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Where you are in the faith">
          {STAGES.map((s) => {
            const on = profile.stage === s.id
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => updateProfile({ stage: on ? null : s.id })}
                className={`card relative p-5 text-left transition ${on ? 'border-gold ring-1 ring-gold' : 'hover:border-gold/60'}`}
              >
                {on && <Check className="absolute top-4 right-4 size-4 text-gold" />}
                <span className="block font-display text-xl font-semibold">{s.label}</span>
                <span className="mt-1 block text-sm text-muted">{s.text}</span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="mt-10">
        <SectionHeading title="Weekly reading goal" />
        <p className="mt-4 text-sm text-muted">
          Time spent in the reader counts toward it. Slow, attentive reading is the aim, not speed.
        </p>
        <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label="Minutes a week">
          {GOALS.map((g) => (
            <button
              key={g}
              type="button"
              role="radio"
              aria-checked={profile.goalMinutes === g}
              onClick={() => updateProfile({ goalMinutes: g })}
              className={`rounded-full border px-4 py-2 text-sm transition ${
                profile.goalMinutes === g
                  ? 'border-wine bg-wine text-white dark:text-paper'
                  : 'border-line bg-surface text-muted hover:text-ink'
              }`}
            >
              {formatMinutes(g)} a week
            </button>
          ))}
        </div>
      </section>

      <BackupSection />
    </div>
  )
}

function BackupSection() {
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
    <section className="mt-16">
      <SectionHeading title="Back up or move your reading" />
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="card p-6">
          <h3 className="font-display text-xl font-semibold">Save a backup</h3>
          <p className="mt-1 text-sm text-muted">
            Download a small file with your progress, plans, notes and settings.
          </p>
          <button
            className="btn-primary mt-4"
            onClick={() =>
              downloadText(`orthodox-book-club-backup-${today()}.json`, JSON.stringify(createBackup(), null, 2), 'application/json')
            }
          >
            <Download className="size-4" /> Download backup
          </button>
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
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
        <p>Nothing is uploaded: the file stays on your device.</p>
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
    </section>
  )
}
