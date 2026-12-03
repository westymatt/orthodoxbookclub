import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ReadingListCard } from '../components/Cards'
import { Chip, PageHeader, PageTitle } from '../components/ui'
import { useLibrary } from '../data/context'
import { useLists } from '../data/lists'
import { countRead, useProgress } from '../lib/progress'
import { createList } from '../lib/shelf'
import { usePersisted } from '../lib/store'
import type { Level, Pace, ReadingList } from '../types'

const LEVELS: Level[] = ['Introductory', 'Intermediate', 'Advanced']
const PACES: { value: Pace; label: string }[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'daily', label: 'Daily' },
]

export function ReadingLists() {
  const lib = useLibrary()
  const { mine, curated } = useLists()
  const progress = useProgress()
  const [level, setLevel] = usePersisted('lists.level', '')
  const [pace, setPace] = usePersisted('lists.pace', '')

  const levels = LEVELS.filter((l) => curated.some((list) => list.level === l))
  const begun = (list: ReadingList) => {
    const keys = lib.resolve(list).map((r) => r.key)
    const done = countRead(progress, keys)
    return Boolean(progress.plans[list.id]) || (done > 0 && done < keys.length)
  }

  const lists = curated.filter((l) => (!level || l.level === level) && (!pace || (l.pace ?? 'weekly') === pace))
  const inProgress = lists.filter(begun)
  const others = lists.filter((l) => !begun(l))

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <PageTitle>Reading lists</PageTitle>
      <PageHeader eyebrow="Reading lists" title="Paths through the Fathers">
        Each list gathers chosen chapters into an order meant to be read slowly, alongside the Scriptures and your
        catechism. Follow one week by week, or as a short daily plan, or make your own.
      </PageHeader>

      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-3">
          <h2 className="font-display text-3xl font-semibold">My lists</h2>
          <NewList />
        </div>
        {mine.length ? (
          <Grid lists={mine} />
        ) : (
          <p className="mt-4 text-muted">
            Make a list of your own from any chapters in the library: for Lent, for a class, or just for you. Use{' '}
            <em>Add to list</em> beside any chapter.
          </p>
        )}
      </section>

      <div className="mt-14 flex flex-wrap items-center gap-2" role="group" aria-label="Filter lists">
        {levels.map((l) => (
          <Chip key={l} active={level === l} onClick={() => setLevel(level === l ? '' : l)}>
            {l}
          </Chip>
        ))}
        <span className="mx-1 h-4 w-px bg-line" />
        {PACES.map((p) => (
          <Chip key={p.value} active={pace === p.value} onClick={() => setPace(pace === p.value ? '' : p.value)}>
            {p.label}
          </Chip>
        ))}
      </div>

      {inProgress.length > 0 && (
        <section className="mt-8">
          <h2 className="eyebrow">In progress</h2>
          <Grid lists={inProgress} />
        </section>
      )}
      {others.length > 0 && (
        <section className="mt-8">
          {inProgress.length > 0 && <h2 className="eyebrow">More lists</h2>}
          <Grid lists={others} />
        </section>
      )}
      {lists.length === 0 && <p className="mt-12 text-center text-muted">No lists match these filters.</p>}
    </div>
  )
}

/** Name a new list and go straight to it. */
function NewList() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (title.trim()) navigate(`/lists/${createList(title)}`)
      }}
    >
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Name a new list…"
        aria-label="Name of a new list"
        maxLength={80}
        className="w-52 rounded-full border border-line bg-surface px-4 py-1.5 text-sm outline-none focus:border-gold"
      />
      <button type="submit" className="btn-primary py-1.5" disabled={!title.trim()}>
        <Plus className="size-4" /> New list
      </button>
    </form>
  )
}

function Grid({ lists }: { lists: ReadingList[] }) {
  return (
    <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {lists.map((l) => (
        <ReadingListCard key={l.id} list={l} />
      ))}
    </div>
  )
}
