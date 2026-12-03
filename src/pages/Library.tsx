import { Search } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { WorkCard } from '../components/Cards'
import { Chip, PageHeader, PageTitle } from '../components/ui'
import { useLibrary } from '../data/context'
import { readerHref } from '../lib/format'
import { useShelf } from '../lib/shelf'
import { usePersisted } from '../lib/store'

const SAVED = 'Saved'

export function Library() {
  const lib = useLibrary()
  const { saved } = useShelf()
  const [q, setQ] = useState('')
  // '' = all works; 'Saved' = the reader's shelf; otherwise a topic tag.
  const [tag, setTag] = usePersisted('library.tag', '')

  const tags = useMemo(() => [...new Set(lib.works.flatMap((w) => w.tags ?? []))].sort(), [lib.works])
  const query = useDeferredValue(q).trim().toLowerCase()

  // Search matches work titles, authors and chapter titles.
  const results = lib.works
    .filter((w) => !tag || (tag === SAVED ? saved[w.id] : w.tags?.includes(tag)))
    .map((w) => {
      if (!query) return { work: w, chapters: [] }
      const author = lib.father(w.author)?.name ?? ''
      const hay = `${w.title} ${w.originalTitle ?? ''} ${author} ${w.summary ?? ''}`.toLowerCase()
      const chapters = w.chapters.filter((c) => `${c.label} ${c.title}`.toLowerCase().includes(query))
      return hay.includes(query) || chapters.length ? { work: w, chapters } : null
    })
    .filter((x) => x !== null)

  const byFather = lib.fathers
    .map((f) => ({ father: f, items: results.filter((r) => r.work.author === f.id) }))
    .filter((g) => g.items.length)
  const orphans = results.filter((r) => !lib.father(r.work.author))

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <PageTitle>Library</PageTitle>
      <PageHeader eyebrow="The library" title="Writings of the Fathers">
        Every work in the collection, arranged by author. Open a work to see its chapters, or read the whole text.
      </PageHeader>

      <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
        <label className="relative w-full shrink-0 sm:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            aria-label="Search works and chapters"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search works and chapters…"
            className="w-full rounded-full border border-line bg-surface py-2.5 pl-10 pr-4 text-sm outline-none placeholder:text-muted focus:border-gold"
          />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter works">
          {[SAVED, ...tags].map((t) => (
            <Chip key={t} active={tag === t} onClick={() => setTag(tag === t ? '' : t)}>
              {t === SAVED ? `Saved (${Object.keys(saved).length})` : t}
            </Chip>
          ))}
        </div>
      </div>

      {results.length === 0 && (
        <p className="mt-16 text-center text-muted">
          {tag === SAVED && !query
            ? 'Save a book with its bookmark and it will appear here.'
            : 'Nothing matches your search.'}
        </p>
      )}

      {[...byFather, ...(orphans.length ? [{ father: null, items: orphans }] : [])].map(({ father, items }) => (
        <section key={father?.id ?? 'other'} className="mt-14">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-line pb-3">
            <h2 className="font-display text-3xl font-semibold text-balance">{father?.name ?? 'Other writings'}</h2>
            {father && (
              <p className="text-sm text-muted">
                {[father.office, father.lived].filter(Boolean).join(' · ')}
                {father.feastDays?.length ? ` · Commemorated ${father.feastDays.join(', ')}` : ''}
              </p>
            )}
          </div>
          {father?.bio && <p className="mt-4 max-w-3xl leading-relaxed text-ink/80">{father.bio}</p>}
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            {items.map(({ work, chapters }) => (
              <div key={work.id}>
                <WorkCard work={work} />
                {chapters.length > 0 && (
                  <ul className="mt-2 space-y-1 pl-4">
                    {chapters.map((c) => (
                      <li key={c.id}>
                        <Link to={readerHref({ work: work.id, chapter: c.id })} className="text-sm text-wine hover:underline">
                          {c.label}: {c.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
