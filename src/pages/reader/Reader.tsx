import { ArrowLeft, ArrowRight, Bookmark, Check, Clock, MessageCircleQuestion, Search, Undo2, X } from 'lucide-react'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { PrayerBeforeReading } from '../../components/Devotional'
import { GlossaryText } from '../../components/GlossaryText'
import { OrthodoxCross } from '../../components/OrthodoxCross'
import { AddToList } from '../../components/Shelf'
import { PageTitle } from '../../components/ui'
import { useLibrary } from '../../data/context'
import { isTyping } from '../../lib/dom'
import { asset, firstSection, pageSpan } from '../../lib/format'
import { setFocus, usePreferences, useReaderView } from '../../lib/preferences'
import { isRead, recordVisit, savePosition, setRead, useProgress } from '../../lib/progress'
import { parseQuery } from '../../lib/search'
import { NotFound } from '../NotFound'
import { MobileBar } from './MobileBar'
import { PdfPages } from './PdfPages'
import { ReaderSettings } from './ReaderSettings'
import { ReflectionNotes } from './ReflectionNotes'
import { TextView } from './TextView'
import { ReaderToolbar } from './Toolbar'
import { scrollToPage, useCurrentPage } from './useCurrentPage'
import { useReadingTimer } from './useReadingTimer'
import { useWakeLock } from './useWakeLock'
import { useReadingContext, type ReadingContext, type Stop } from './useReadingContext'

export function Reader() {
  const ctx = useReadingContext()
  if (!ctx) return <NotFound />
  // Keyed, so per-reading state (resume point, view fallback) starts fresh for each reading.
  return <ReaderBody key={ctx.key} ctx={ctx} />
}

function ReaderBody({ ctx }: { ctx: ReadingContext }) {
  const lib = useLibrary()
  const progress = useProgress()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { focus } = usePreferences()
  const preferredView = useReaderView()
  const [settingsOpen, setSettingsOpen] = useState(false)

  const { work, chapter, reading, list, key, startPage, endPage, next, prev } = ctx
  const read = isRead(progress, key)
  const author = lib.father(work.author)
  const pdfUrl = asset(work.pdf)
  const title = reading?.title ?? chapter.title

  const query = params.get('q') ?? ''
  const terms = useMemo(() => parseQuery(query), [query])
  const targetPage = Number(params.get('page')) || undefined

  const [textMissing, setTextMissing] = useState(false)
  const view = textMissing ? 'pages' : preferredView

  useEffect(() => {
    recordVisit(work.id, chapter.id, list?.id)
  }, [work.id, chapter.id, list?.id])
  useReadingTimer()
  useWakeLock()

  // Where the reader left off, captured once so it does not move as they scroll.
  const [resumeFrom, setResumeFrom] = useState(() => {
    const p = progress.positions[key]
    return !read && !targetPage && p && p > startPage && p <= endPage ? p : undefined
  })

  // Track the page in view; remember it once the reader has actually scrolled.
  const [page, setPage] = useState<number>()
  const scrolled = useRef(false)
  useEffect(() => {
    const onScroll = () => (scrolled.current = true)
    addEventListener('scroll', onScroll, { once: true, passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [])
  const [rendered, setRendered] = useState(0)
  const onRendered = useCallback(() => setRendered((n) => n + 1), [])
  const onUnavailable = useCallback(() => setTextMissing(true), [])
  const pagesRef = useRef<HTMLDivElement>(null)
  useCurrentPage(
    pagesRef,
    (p) => {
      setPage(p)
      if (scrolled.current) savePosition(key, p)
    },
    `${view}:${rendered}`,
  )

  // Arriving from search: bring the first match (or its page) into view.
  const jumped = useRef(false)
  useEffect(() => {
    if (jumped.current || !rendered || (!terms.length && !targetPage)) return
    jumped.current = true
    const hit =
      (targetPage && document.querySelector(`[data-hit="${targetPage}"]`)) || document.querySelector('[data-hit]')
    if (hit) hit.scrollIntoView({ behavior: 'smooth', block: 'center' })
    else if (targetPage) scrollToPage(targetPage)
  }, [rendered, terms, targetPage])

  // ← / → move between readings; F toggles focus mode; Esc leaves it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || isTyping(e.target)) return
      if (e.key === 'f' || e.key === 'F') return setFocus(!focus)
      if (e.key === 'Escape' && focus) return setFocus(false)
      const href = e.key === 'ArrowLeft' ? prev?.href : e.key === 'ArrowRight' ? next?.href : undefined
      if (href) {
        e.preventDefault()
        navigate(href)
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [prev?.href, next?.href, navigate, focus])

  // Chapters often begin or end partway down a page: in the page view, say where to start and stop.
  const startsMidPage = startPage === chapter.startPage && ctx.before?.endPage === startPage
  const endsMidPage = endPage === chapter.endPage && ctx.after?.startPage === endPage

  const finish = () => {
    setRead(key, true)
    if (next) navigate(next.href)
    else if (list) navigate(`/lists/${list.id}`)
  }

  const clearSearch = () =>
    setParams(
      (p) => {
        p.delete('q')
        p.delete('page')
        return p
      },
      { replace: true },
    )

  return (
    <div>
      <PageTitle>{`${title} · ${work.title}`}</PageTitle>
      <ReaderToolbar
        backTo={list ? `/lists/${list.id}` : `/library/${work.id}`}
        backLabel={list ? list.title : work.title}
        position={ctx.position}
        pdfHref={`${pdfUrl}#page=${page ?? startPage}`}
        page={page}
        textAvailable={!textMissing}
      />

      <article className="mx-auto max-w-5xl px-4 pt-10 max-md:pb-20 sm:px-6">
        <header className="mx-auto max-w-3xl text-center">
          <p className="text-sm text-muted">
            {author?.name} ·{' '}
            <Link to={`/library/${work.id}`} className="italic hover:text-wine">
              {work.title}
            </Link>
          </p>
          <p
            className={`mt-6 font-display text-lg font-semibold text-gold lining-nums ${
              /^[A-Za-z]/.test(chapter.label) ? 'tracking-[0.25em] uppercase' : 'tracking-wide'
            }`}
          >
            {chapter.label}
          </p>
          <h1 className="mt-2 font-display text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">
            {title}
          </h1>
          <p className="mt-3 flex flex-wrap items-center justify-center gap-x-3 text-sm text-muted">
            {chapter.sections && chapter.sections !== chapter.label && <span>{chapter.sections}</span>}
            <span>{pageSpan(startPage, endPage)} of the PDF</span>
            <span className="flex items-center gap-1">
              <Clock className="size-3.5" /> about {ctx.minutes} min
            </span>
          </p>
        </header>

        {!focus && <PrayerBeforeReading className="mt-8" />}

        {(reading?.note || reading?.questions?.length) && (
          <aside className="card mx-auto mt-6 max-w-3xl border-gold/40 bg-gold-soft/30 p-6">
            {reading.note && (
              <p className="font-serif text-lg leading-relaxed text-pretty">
                <GlossaryText>{reading.note}</GlossaryText>
              </p>
            )}
            {reading.questions?.length ? (
              <div className={reading.note ? 'mt-5 border-t border-gold/30 pt-4' : ''}>
                <p className="flex items-center gap-2 text-xs font-semibold tracking-wider text-gold uppercase">
                  <MessageCircleQuestion className="size-4" /> For reflection and discussion
                </p>
                <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed">
                  {reading.questions.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ol>
              </div>
            ) : null}
          </aside>
        )}

        {resumeFrom && (
          <Banner icon={<Bookmark className="size-4 text-gold" />} onDismiss={() => setResumeFrom(undefined)}>
            You were reading page {resumeFrom}.{' '}
            <button
              className="font-medium text-wine hover:underline"
              onClick={() => {
                scrollToPage(resumeFrom)
                setResumeFrom(undefined)
              }}
            >
              Continue where you left off
            </button>
          </Banner>
        )}

        {terms.length > 0 && (
          <Banner icon={<Search className="size-4 text-gold" />} onDismiss={clearSearch} dismissLabel="Clear highlighting">
            Highlighting <strong className="font-semibold">“{query}”</strong>
          </Banner>
        )}

        {view === 'pages' && startsMidPage && (
          <Hint>
            This reading begins partway down the first page, at{' '}
            <strong>{firstSection(chapter.sections, chapter.label)}</strong>.
          </Hint>
        )}

        <div ref={pagesRef}>
          {view === 'text' ? (
            <Suspense fallback={<TextSkeleton />}>
              <TextView
                work={work}
                chapterId={chapter.id}
                start={startPage}
                end={endPage}
                terms={terms}
                onRendered={onRendered}
                onUnavailable={onUnavailable}
              />
            </Suspense>
          ) : (
            <PdfPages
              url={pdfUrl}
              start={startPage}
              end={endPage}
              terms={terms}
              margin={work.pageMargin}
              onRendered={onRendered}
            />
          )}
        </div>

        {view === 'pages' && endsMidPage && ctx.after && (
          <Hint>
            Stop at <strong>{firstSection(ctx.after.sections, ctx.after.label)}</strong>, where the next chapter
            begins.
          </Hint>
        )}

        <div className="mt-14 flex justify-center" aria-hidden>
          <span className="flex items-center gap-4 text-gold/70">
            <span className="h-px w-16 bg-gradient-to-l from-gold/50 to-transparent" />
            <OrthodoxCross className="h-6" />
            <span className="h-px w-16 bg-gradient-to-r from-gold/50 to-transparent" />
          </span>
        </div>

        <ReflectionNotes readingKey={key} hasQuestions={Boolean(reading?.questions?.length)} />

        <footer className="mx-auto mt-12 max-w-3xl">
          <div className="flex flex-col items-center gap-3 text-center">
            {read && !next ? (
              <button onClick={() => setRead(key, false)} className="btn-ghost px-6 py-3">
                <Check className="size-4" /> Marked as read
              </button>
            ) : (
              <button onClick={finish} className="btn-primary px-6 py-3 text-base">
                <Check className="size-4" />
                {next ? 'Mark as read & continue' : 'Mark as read'}
              </button>
            )}
            {read && next && (
              <button
                onClick={() => setRead(key, false)}
                className="flex items-center gap-1 text-xs text-muted hover:text-ink"
              >
                <Undo2 className="size-3" /> Marked as read · undo
              </button>
            )}
            <AddToList work={work.id} chapter={chapter.id} className="btn mt-1 py-1.5 text-sm text-muted hover:text-ink" />
          </div>

          <nav className="mt-10 grid gap-3 sm:grid-cols-2" aria-label="Readings">
            {prev ? <NavCard stop={prev} dir="prev" /> : <span />}
            {next && <NavCard stop={next} dir="next" />}
          </nav>
          <p className="mt-4 hidden text-center text-xs text-muted sm:block">
            Keys: <Kbd>←</Kbd> <Kbd>→</Kbd> previous / next reading · <Kbd>F</Kbd> focus mode · <Kbd>/</Kbd> search
          </p>
        </footer>
      </article>

      <MobileBar
        prev={prev}
        next={next}
        page={page}
        startPage={startPage}
        endPage={endPage}
        textAvailable={!textMissing}
        onSettings={() => setSettingsOpen(true)}
      />
      <ReaderSettings open={settingsOpen} onClose={() => setSettingsOpen(false)} view={view} />
    </div>
  )
}

function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-line bg-surface px-1.5 font-sans">{children}</kbd>
}

function Banner({
  icon,
  children,
  onDismiss,
  dismissLabel = 'Dismiss',
}: {
  icon: ReactNode
  children: ReactNode
  onDismiss: () => void
  dismissLabel?: string
}) {
  return (
    <div className="card mx-auto mt-6 flex max-w-3xl items-center gap-3 px-4 py-3 text-sm print:hidden">
      {icon}
      <p className="flex-1">{children}</p>
      <button
        onClick={onDismiss}
        className="grid size-7 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
        aria-label={dismissLabel}
        title={dismissLabel}
      >
        <X className="size-4" />
      </button>
    </div>
  )
}

function Hint({ children }: { children: ReactNode }) {
  return (
    <p className="mx-auto mt-6 max-w-3xl rounded-xl border border-dashed border-gold/50 px-4 py-2.5 text-center text-sm text-muted">
      {children}
    </p>
  )
}

function TextSkeleton() {
  return (
    <div className="mx-auto mt-10 max-w-[40rem] space-y-3" role="status" aria-label="Loading text">
      {Array.from({ length: 12 }, (_, i) => (
        <div key={i} className="h-4 animate-pulse rounded bg-surface-2" style={{ width: `${88 + ((i * 7) % 12)}%` }} />
      ))}
    </div>
  )
}

function NavCard({ stop, dir }: { stop: Stop; dir: 'prev' | 'next' }) {
  const Icon = dir === 'prev' ? ArrowLeft : ArrowRight
  return (
    <Link
      to={stop.href}
      rel={dir}
      className={`card group flex items-center gap-3 p-4 transition hover:border-gold/60 ${
        dir === 'next' ? 'sm:col-start-2 sm:flex-row-reverse sm:text-right' : ''
      }`}
    >
      <Icon className="size-5 shrink-0 text-muted transition group-hover:text-wine" />
      <div className="min-w-0">
        <p className="text-xs text-muted">{dir === 'prev' ? 'Previous' : 'Next'}</p>
        <p className="truncate font-display text-lg font-semibold group-hover:text-wine">
          {stop.chapter.label}: {stop.chapter.title}
        </p>
      </div>
    </Link>
  )
}
