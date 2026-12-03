import { Search as SearchIcon } from 'lucide-react'
import { Suspense, use, useDeferredValue, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PageHeader, PageTitle } from '../components/ui'
import { useLibrary } from '../data/context'
import { allTexts } from '../data/text'
import { readerHref, plural } from '../lib/format'
import { highlight, parseQuery, search, type SearchHit } from '../lib/search'

const SUGGESTIONS = ['image of God', 'Theotokos', 'tradition', 'demons', 'resurrection', 'baptism']

export function Search() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const query = useDeferredValue(q)

  const setQuery = (value: string) =>
    setParams(value ? { q: value } : {}, { replace: true, preventScrollReset: true })

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <PageTitle>Search</PageTitle>
      <PageHeader eyebrow="Search" title="Search the Fathers">
        Find a word or phrase in every text in the library. Put a phrase in quotes to search for it exactly.
      </PageHeader>

      <label className="relative mt-10 block">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted" />
        <input
          type="search"
          autoFocus
          aria-label="Search the texts"
          value={q}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='e.g. "image of God"'
          className="w-full rounded-2xl border border-line bg-surface py-4 pr-5 pl-14 font-serif text-xl shadow-sm outline-none placeholder:text-muted/70 focus:border-gold"
        />
      </label>

      {!parseQuery(query).length ? (
        <div className="mt-6 flex flex-wrap items-center gap-2 text-sm text-muted">
          Try:
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => setQuery(s.includes(' ') ? `"${s}"` : s)}
              className="rounded-full border border-line bg-surface px-3 py-1 text-xs hover:border-gold hover:text-ink"
            >
              {s}
            </button>
          ))}
        </div>
      ) : (
        <Suspense fallback={<p className="mt-10 text-center text-muted">Loading the texts…</p>}>
          <Results query={query} stale={query !== q} />
        </Suspense>
      )}
    </div>
  )
}

function Results({ query, stale }: { query: string; stale: boolean }) {
  const lib = useLibrary()
  const texts = use(allTexts(lib.works))
  const hits = useMemo(() => search(texts, query), [texts, query])
  const terms = useMemo(() => parseQuery(query), [query])

  if (!texts.length) {
    return (
      <p className="card mt-10 p-8 text-center text-muted">
        Search needs the extracted text of the PDFs. Run <code>npm run extract-text</code> and reload.
      </p>
    )
  }

  // Group hits by work, keeping the library's order.
  const groups = lib.works
    .map((work) => ({ work, hits: hits.filter((h) => h.work === work) }))
    .filter((g) => g.hits.length)

  return (
    <div className={`mt-10 transition-opacity ${stale ? 'opacity-60' : ''}`} aria-live="polite">
      <p className="text-sm text-muted">
        {hits.length === 0
          ? 'No passages found. Try fewer words, or another spelling.'
          : `${plural(hits.length, 'passage')}${hits.length >= 100 ? ' (showing the first 100)' : ''} in ${plural(groups.length, 'work')}`}
      </p>
      {groups.map(({ work, hits }) => (
        <section key={work.id} className="mt-10">
          <h2 className="flex items-baseline justify-between gap-4 border-b border-line pb-2">
            <span className="font-display text-2xl font-semibold">{work.title}</span>
            <span className="shrink-0 text-xs text-muted">{lib.father(work.author)?.name}</span>
          </h2>
          <ol className="mt-2 divide-y divide-line/70">
            {hits.map((h, i) => (
              <Hit key={i} hit={h} query={query} terms={terms} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}

function Hit({ hit, query, terms }: { hit: SearchHit; query: string; terms: string[] }) {
  const href = hit.chapter
    ? `${readerHref({ work: hit.work.id, chapter: hit.chapter.id })}?${new URLSearchParams({ q: query, page: String(hit.page) })}`
    : undefined
  const body = (
    <>
      <p className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted">
        {hit.chapter && (
          <span className="font-medium text-gold">
            {hit.chapter.label}: {hit.chapter.title}
          </span>
        )}
        {hit.section !== undefined && <span>§{hit.section}</span>}
        <span>p. {hit.page}</span>
      </p>
      <p className="mt-1.5 font-serif text-[17px] leading-relaxed text-ink/85">
        {highlight(hit.snippet, terms).map((s, i) =>
          s.match ? (
            <mark key={i} className="rounded-sm bg-gold-soft px-0.5 text-ink">
              {s.text}
            </mark>
          ) : (
            s.text
          ),
        )}
      </p>
    </>
  )
  return (
    <li>
      {href ? (
        <Link to={href} className="-mx-3 block rounded-xl px-3 py-4 transition hover:bg-surface">
          {body}
        </Link>
      ) : (
        <div className="py-4">{body}</div>
      )}
    </li>
  )
}
