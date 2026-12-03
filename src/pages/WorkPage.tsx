import { Check, Clock, Download, ExternalLink } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { BookCover } from '../components/Cards'
import { AddToList, SaveButton } from '../components/Shelf'
import { BackLink, PageTitle, ProgressBar } from '../components/ui'
import { useLibrary } from '../data/context'
import { readingKey } from '../data/model'
import { asset, pageSpan, readerHref, readingMinutes } from '../lib/format'
import { countRead, isRead, useProgress } from '../lib/progress'
import { NotFound } from './NotFound'

export function WorkPage() {
  const { workId = '' } = useParams()
  const lib = useLibrary()
  const progress = useProgress()
  const work = lib.work(workId)
  if (!work) return <NotFound />

  const author = lib.father(work.author)
  const pdfUrl = asset(work.pdf)
  const inLists = lib.listsContaining(work.id)
  const keys = work.chapters.map((c) => readingKey(work.id, c.id))
  const done = countRead(progress, keys)
  const firstUnread = work.chapters.find((c) => !isRead(progress, readingKey(work.id, c.id)))
  const start = firstUnread ?? work.chapters[0]

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <PageTitle>{work.title}</PageTitle>
      <BackLink to="/library">Library</BackLink>

      <header className="mt-8 flex flex-col gap-8 sm:flex-row">
        <BookCover work={work} size="lg" />
        <div>
          <p className="eyebrow">{author?.name ?? work.author}</p>
          <h1 className="mt-2 font-display text-5xl font-semibold leading-tight tracking-tight">{work.title}</h1>
          {work.originalTitle && <p className="mt-1 font-serif text-xl italic text-muted">{work.originalTitle}</p>}
          <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
            {work.date && (
              <div>
                <dt className="inline">Written </dt>
                <dd className="inline text-ink">{work.date}</dd>
              </div>
            )}
            {work.translator && (
              <div>
                <dt className="inline">Translated by </dt>
                <dd className="inline text-ink">{work.translator}</dd>
              </div>
            )}
            {work.edition && (
              <div>
                <dt className="inline">Edition </dt>
                <dd className="inline text-ink">{work.edition}</dd>
              </div>
            )}
          </dl>
          {work.summary && <p className="mt-5 leading-relaxed text-ink/80">{work.summary}</p>}
          <div className="mt-6 flex flex-wrap gap-2">
            {start && (
              <Link to={readerHref({ work: work.id, chapter: start.id })} className="btn-primary">
                {done === 0 ? 'Start reading' : firstUnread ? 'Continue reading' : 'Read again'}
              </Link>
            )}
            <SaveButton workId={work.id} />
            <a href={pdfUrl} target="_blank" rel="noreferrer" className="btn-ghost">
              <ExternalLink className="size-4" /> Open full PDF
            </a>
            <a href={pdfUrl} download className="btn-ghost">
              <Download className="size-4" /> Download
            </a>
          </div>
        </div>
      </header>

      {inLists.length > 0 && (
        <p className="mt-8 text-sm text-muted">
          Appears in:{' '}
          {inLists.map((l, i) => (
            <span key={l.id}>
              {i > 0 && ', '}
              <Link to={`/lists/${l.id}`} className="text-wine hover:underline">
                {l.title}
              </Link>
            </span>
          ))}
        </p>
      )}

      <section className="mt-12">
        <div className="flex flex-col gap-3 border-b border-line pb-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="font-display text-3xl font-semibold">Contents</h2>
          {done > 0 && <ProgressBar done={done} total={keys.length} className="sm:w-56" />}
        </div>
        <ol className="divide-y divide-line">
          {work.chapters.map((c) => {
            const read = isRead(progress, readingKey(work.id, c.id))
            return (
              <li key={c.id} className="flex items-center gap-1">
                <Link
                  to={readerHref({ work: work.id, chapter: c.id })}
                  className="group flex min-w-0 flex-1 items-baseline gap-4 py-4 transition hover:bg-surface-2/50 sm:px-2"
                >
                  <span className="w-24 shrink-0 font-display text-lg font-semibold text-gold lining-nums sm:w-28">{c.label}</span>
                  <span className="flex-1 leading-snug group-hover:text-wine">
                    {c.title}
                    {c.sections && c.sections !== c.label && <span className="ml-2 text-xs text-muted">{c.sections}</span>}
                  </span>
                  {read && <Check className="size-4 self-center text-gold" aria-label="Read" />}
                  <span className="hidden shrink-0 items-center gap-1 text-xs text-muted sm:flex">
                    <Clock className="size-3" />
                    {readingMinutes(c.endPage - c.startPage + 1, work.wordsPerPage)} min
                  </span>
                  <span className="w-16 shrink-0 text-right text-xs text-muted tabular-nums">
                    {pageSpan(c.startPage, c.endPage)}
                  </span>
                </Link>
                <AddToList
                  work={work.id}
                  chapter={c.id}
                  label=""
                  className="grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
                />
              </li>
            )
          })}
        </ol>
      </section>
    </div>
  )
}
