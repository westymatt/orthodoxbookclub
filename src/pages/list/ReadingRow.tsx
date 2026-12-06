import { ArrowDown, ArrowRight, ArrowUp, Check, Clock, NotebookPen, X } from 'lucide-react'
import { Link } from 'react-router'
import { useLibrary } from '../../data/context'
import { pageSpan, plural, readerHref } from '../../lib/format'
import { setRead } from '../../lib/progress'
import { moveInList, removeFromList } from '../../lib/shelf'
import type { ResolvedReading } from '../../types'

export function ReadingRow({
  reading: r,
  listId,
  read,
  upNext,
  hasNote,
  editing = false,
  last = false,
}: {
  reading: ResolvedReading
  listId: string
  read: boolean
  upNext: boolean
  hasNote: boolean
  /** Show reorder and remove controls (custom lists only). */
  editing?: boolean
  last?: boolean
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
        className={`relative mt-1 grid size-7 shrink-0 place-items-center rounded-full border-2 transition before:absolute before:-inset-2.5 print:border ${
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
      {editing ? (
        <span className="flex shrink-0 flex-col gap-1 sm:flex-row print:hidden">
          <IconButton label="Move up" disabled={r.index === 0} onClick={() => moveInList(listId, r.index, -1)}>
            <ArrowUp className="size-4" />
          </IconButton>
          <IconButton label="Move down" disabled={last} onClick={() => moveInList(listId, r.index, 1)}>
            <ArrowDown className="size-4" />
          </IconButton>
          <IconButton label="Remove from list" onClick={() => removeFromList(listId, r.work, r.chapter)}>
            <X className="size-4" />
          </IconButton>
        </span>
      ) : (
        <ArrowRight className="mt-1 hidden size-5 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-wine sm:block print:hidden" />
      )}
    </li>
  )
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="grid size-8 place-items-center rounded-full text-muted transition hover:bg-surface-2 hover:text-ink disabled:opacity-30 pointer-coarse:size-10"
    >
      {children}
    </button>
  )
}
