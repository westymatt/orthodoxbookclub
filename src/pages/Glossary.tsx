import { Search } from 'lucide-react'
import { useDeferredValue, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { PageHeader, PageTitle } from '../components/ui'
import { useLibrary } from '../data/context'
import { normalize } from '../lib/search'

export function Glossary() {
  const { glossary } = useLibrary()
  const { hash } = useLocation()
  const [q, setQ] = useState('')
  const query = normalize(useDeferredValue(q).trim())

  // Hash routing leaves the fragment to us: /glossary#theotokos scrolls to the entry.
  const target = hash.slice(1)
  useEffect(() => {
    if (target) document.getElementById(target)?.scrollIntoView({ block: 'center' })
  }, [target])

  const entries = [...glossary]
    .sort((a, b) => a.term.localeCompare(b.term))
    .filter(
      (e) =>
        !query ||
        normalize([e.term, ...(e.aliases ?? []), e.definition].join(' ')).includes(query),
    )
  const byId = new Map(glossary.map((e) => [e.id, e]))
  const letters = [...new Set(entries.map((e) => e.term[0].toUpperCase()))]

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <PageTitle>Glossary</PageTitle>
      <PageHeader eyebrow="Glossary" title="Words of the faith">
        Short explanations of words you will meet in the readings. In reading notes, underlined words open their
        definition.
      </PageHeader>

      <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
        <label className="relative w-full shrink-0 sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            aria-label="Filter the glossary"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Find a word…"
            className="w-full rounded-full border border-line bg-surface py-2.5 pr-4 pl-10 text-sm outline-none placeholder:text-muted focus:border-gold"
          />
        </label>
        <nav className="flex flex-wrap gap-1 text-sm" aria-label="Letters">
          {letters.map((l) => (
            <a
              key={l}
              href={`#/glossary#letter-${l}`}
              onClick={(e) => {
                e.preventDefault()
                document.getElementById(`letter-${l}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
              className="grid size-8 place-items-center rounded-full font-display text-base font-semibold text-muted hover:bg-surface hover:text-wine"
            >
              {l}
            </a>
          ))}
        </nav>
      </div>

      {entries.length === 0 && <p className="mt-12 text-center text-muted">No entries match “{q}”.</p>}

      <dl className="mt-10">
        {entries.map((e, i) => {
          const letter = e.term[0].toUpperCase()
          const firstOfLetter = i === 0 || entries[i - 1].term[0].toUpperCase() !== letter
          return (
            <div key={e.id}>
              {firstOfLetter && (
                <p
                  id={`letter-${letter}`}
                  className="mt-10 mb-2 scroll-mt-28 border-b border-line pb-1 font-display text-3xl font-semibold text-gold first:mt-0"
                >
                  {letter}
                </p>
              )}
              <div
                id={e.id}
                className={`scroll-mt-28 rounded-xl px-4 py-4 transition-colors ${
                  target === e.id ? 'bg-gold-soft/50 ring-1 ring-gold/40' : ''
                }`}
              >
                <dt className="font-display text-2xl font-semibold">{e.term}</dt>
                <dd className="mt-1 font-serif text-lg leading-relaxed text-pretty text-ink/85">{e.definition}</dd>
                {e.related?.length ? (
                  <dd className="mt-2 text-xs text-muted">
                    See also:{' '}
                    {e.related
                      .map((id) => byId.get(id))
                      .filter((r) => r !== undefined)
                      .map((r, k) => (
                        <span key={r.id}>
                          {k > 0 && ', '}
                          <Link to={`/glossary#${r.id}`} className="text-wine hover:underline">
                            {r.term}
                          </Link>
                        </span>
                      ))}
                  </dd>
                ) : null}
              </div>
            </div>
          )
        })}
      </dl>
    </div>
  )
}
