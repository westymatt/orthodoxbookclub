import { ArrowRight, Check, Download, NotebookPen, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ReadingListCard } from '../components/Cards'
import { PageHeader, PageTitle, SectionHeading } from '../components/ui'
import { useLibrary } from '../data/context'
import { readingKey } from '../data/model'
import { checkBackup, createBackup, restoreBackup, type Backup } from '../lib/backup'
import { downloadText, plural, readerHref } from '../lib/format'
import { notesMarkdown, useNotes } from '../lib/notes'
import { countRead, useProgress } from '../lib/progress'
import { today } from '../lib/plan'

export function MyReading() {
  const lib = useLibrary()
  const progress = useProgress()
  const notes = useNotes()

  const lists = lib.readingLists.map((list) => {
    const keys = lib.resolve(list).map((r) => r.key)
    return { list, done: countRead(progress, keys), total: keys.length }
  })
  const started = lists.filter((l) => l.done > 0 || progress.plans[l.list.id])

  // Every chapter, for looking up notes and finished readings by key.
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
        `From ${lib.site.title}, ${new Date().toLocaleDateString()}`,
        lib.works.map((work) => ({
          heading: work.title,
          items: noted
            .filter((n) => n.work === work)
            .map((n) => ({ title: `${n.chapter.label}: ${n.chapter.title}`, work: work.title, note: n.note })),
        })),
      ),
    )

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <PageTitle>My reading</PageTitle>
      <PageHeader eyebrow="My reading" title="Your progress and notes">
        Everything here is kept in this browser only. Use a backup to move it to another device.
      </PageHeader>

      <dl className="mt-10 grid grid-cols-3 gap-3 sm:max-w-xl">
        {[
          ['Readings finished', Object.keys(progress.read).length],
          ['Lists begun', started.length],
          ['Notes written', noted.length],
        ].map(([label, n]) => (
          <div key={label} className="card px-4 py-3">
            <dd className="font-display text-3xl font-semibold text-wine lining-nums tabular-nums">{n}</dd>
            <dt className="text-xs text-muted">{label}</dt>
          </div>
        ))}
      </dl>

      <section className="mt-16">
        <SectionHeading title="Your reading lists" to="/lists" linkLabel="All lists" />
        {started.length ? (
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {started.map(({ list }) => (
              <ReadingListCard key={list.id} list={list} />
            ))}
          </div>
        ) : (
          <p className="mt-6 text-muted">
            You have not begun a list yet.{' '}
            <Link to="/lists/essentials" className="text-wine hover:underline">
              Start with the essentials
            </Link>
            .
          </p>
        )}
      </section>

      <div className="mt-16 grid gap-12 lg:grid-cols-[1fr_1.3fr]">
        <section>
          <SectionHeading title="Recently finished" />
          {finished.length ? (
            <ul className="mt-4 divide-y divide-line/70">
              {finished.map((f) => (
                <li key={f.key}>
                  <Link
                    to={readerHref({ work: f.work.id, chapter: f.chapter.id })}
                    className="group flex items-center gap-3 py-3"
                  >
                    <Check className="size-4 shrink-0 text-gold" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-lg font-semibold group-hover:text-wine">
                        {f.chapter.title}
                      </span>
                      <span className="block text-xs text-muted italic">{f.work.title}</span>
                    </span>
                    <time className="shrink-0 text-xs text-muted" dateTime={f.at}>
                      {new Date(f.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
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
                <strong>{new Date(pending.created).toLocaleDateString()}</strong> (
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
      <p className="mt-4 flex items-center gap-1 text-xs text-muted">
        <ArrowRight className="size-3" /> Nothing is uploaded: the file stays on your device.
      </p>
    </section>
  )
}
