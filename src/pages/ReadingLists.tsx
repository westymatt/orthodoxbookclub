import { useState } from 'react'
import { ReadingListCard } from '../components/Cards'
import { Chip, PageHeader, PageTitle } from '../components/ui'
import { useLibrary } from '../data/context'
import { countRead, useProgress } from '../lib/progress'
import type { Level, Pace } from '../types'

const LEVELS: Level[] = ['Introductory', 'Intermediate', 'Advanced']
const PACES: { value: Pace; label: string }[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'daily', label: 'Daily' },
]

export function ReadingLists() {
  const lib = useLibrary()
  const progress = useProgress()
  const [level, setLevel] = useState<Level | null>(null)
  const [pace, setPace] = useState<Pace | null>(null)

  const levels = LEVELS.filter((l) => lib.readingLists.some((list) => list.level === l))
  const begun = (id: string) => {
    const list = lib.readingList(id)!
    const keys = lib.resolve(list).map((r) => r.key)
    const done = countRead(progress, keys)
    return Boolean(progress.plans[id]) || (done > 0 && done < keys.length)
  }

  const lists = lib.readingLists.filter(
    (l) => (!level || l.level === level) && (!pace || (l.pace ?? 'weekly') === pace),
  )
  const inProgress = lists.filter((l) => begun(l.id))
  const others = lists.filter((l) => !begun(l.id))

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <PageTitle>Reading lists</PageTitle>
      <PageHeader eyebrow="Reading lists" title="Paths through the Fathers">
        Each list gathers chosen chapters into an order meant to be read slowly, alongside the Scriptures and your
        catechism. Follow one week by week, or as a short daily plan.
      </PageHeader>

      <div className="mt-10 flex flex-wrap items-center gap-2" role="group" aria-label="Filter lists">
        {levels.map((l) => (
          <Chip key={l} active={level === l} onClick={() => setLevel(level === l ? null : l)}>
            {l}
          </Chip>
        ))}
        <span className="mx-1 h-4 w-px bg-line" />
        {PACES.map((p) => (
          <Chip key={p.value} active={pace === p.value} onClick={() => setPace(pace === p.value ? null : p.value)}>
            {p.label}
          </Chip>
        ))}
      </div>

      {inProgress.length > 0 && (
        <section className="mt-10">
          <h2 className="eyebrow">In progress</h2>
          <Grid lists={inProgress} />
        </section>
      )}
      {others.length > 0 && (
        <section className="mt-10">
          {inProgress.length > 0 && <h2 className="eyebrow">More lists</h2>}
          <Grid lists={others} />
        </section>
      )}
      {lists.length === 0 && <p className="mt-12 text-center text-muted">No lists match these filters.</p>}
    </div>
  )
}

function Grid({ lists }: { lists: ReturnType<typeof useLibrary>['readingLists'] }) {
  return (
    <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {lists.map((l) => (
        <ReadingListCard key={l.id} list={l} />
      ))}
    </div>
  )
}
