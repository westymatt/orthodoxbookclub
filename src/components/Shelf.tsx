import { Bookmark, Check, ListChecks, ListPlus, Plus } from 'lucide-react'
import { useId, useState } from 'react'
import { addToList, createList, inList, removeFromList, toggleSaved, useShelf } from '../lib/shelf'

/** Save a book to (or remove it from) the reader's shelf. */
export function SaveButton({
  workId,
  iconOnly = false,
  className = 'btn-ghost',
}: {
  workId: string
  iconOnly?: boolean
  className?: string
}) {
  const saved = Boolean(useShelf().saved[workId])
  return (
    <button
      type="button"
      className={`${className} ${saved ? 'text-gold' : ''}`}
      onClick={() => toggleSaved(workId)}
      aria-pressed={saved}
      title={saved ? 'Remove from my shelf' : 'Save to my shelf'}
    >
      <Bookmark className={`size-4 ${saved ? 'fill-current' : ''}`} />
      <span className={iconOnly ? 'sr-only' : ''}>{saved ? 'Saved' : 'Save'}</span>
    </button>
  )
}

/** "Add to list": a menu of the reader's own lists, with a way to start a new one. */
export function AddToList({
  work,
  chapter,
  className = 'btn-ghost py-1.5',
  label = 'Add to list',
}: {
  work: string
  chapter: string
  className?: string
  label?: string
}) {
  const id = useId()
  const { lists } = useShelf()
  const [title, setTitle] = useState('')
  const count = lists.filter((l) => inList(l, work, chapter)).length

  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        className={className}
        title="Add to one of my lists"
        aria-label={label ? undefined : 'Add to my lists'}
      >
        {count ? <ListChecks className="size-4 text-gold" /> : <ListPlus className="size-4" />}
        {label && <span>{count ? `In ${count} of my lists` : label}</span>}
      </button>
      <div
        id={id}
        popover="auto"
        className="anchored-pop w-72 rounded-2xl border border-line bg-surface p-2 text-sm text-ink shadow-xl"
      >
        <p className="px-2 pt-1 pb-2 text-xs font-semibold tracking-wider text-muted uppercase">My reading lists</p>
        {lists.map((l) => {
          const has = inList(l, work, chapter)
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => (has ? removeFromList(l.id, work, chapter) : addToList(l.id, { work, chapter }))}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-surface-2"
              aria-pressed={has}
            >
              <span
                className={`grid size-4 shrink-0 place-items-center rounded border ${has ? 'border-gold bg-gold text-white dark:text-paper' : 'border-line'}`}
              >
                {has && <Check className="size-3" strokeWidth={3} />}
              </span>
              <span className="truncate">{l.title}</span>
              <span className="ml-auto text-xs text-muted tabular-nums">{l.readings.length}</span>
            </button>
          )
        })}
        <form
          className="mt-1 flex gap-1.5 border-t border-line px-1 pt-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (!title.trim()) return
            createList(title, { work, chapter })
            setTitle('')
          }}
        >
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="New list…"
            aria-label="Name of a new list"
            className="min-w-0 flex-1 rounded-lg border border-line bg-paper px-2 py-1 outline-none focus:border-gold"
          />
          <button type="submit" className="btn-primary px-2.5 py-1" aria-label="Create list" disabled={!title.trim()}>
            <Plus className="size-4" />
          </button>
        </form>
      </div>
    </>
  )
}
