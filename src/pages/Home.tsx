import { ArrowRight, BookOpenText, Languages, ListChecks, Search, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ReadingListCard, WorkCard } from '../components/Cards'
import { BookClubMark, CrossEmblem } from '../components/OrthodoxCross'
import { Today } from '../components/Today'
import { PageTitle, Quote, SectionHeading, Steps } from '../components/ui'
import { useLibrary } from '../data/context'

const STEPS = [
  {
    icon: ListChecks,
    title: 'Choose a reading list',
    text: 'Each list is a short path through chosen chapters, ordered week by week.',
  },
  {
    icon: BookOpenText,
    title: 'Read slowly',
    text: 'Open a reading to see just those pages of the text, with a short introduction.',
  },
  {
    icon: Users,
    title: 'Gather and discuss',
    text: 'Meet with your group, catechist or priest, and talk through the questions together.',
  },
]

export function Home() {
  const lib = useLibrary()
  const featured = lib.readingLists.filter((l) => l.featured)
  const lists = featured.length ? featured : lib.readingLists.slice(0, 3)
  const first = lists[0]

  return (
    <>
      <PageTitle />
      {/* On a phone, what to read next comes before the welcome. */}
      <div className="mx-auto max-w-6xl px-4 pt-4 md:hidden">
        <Today />
      </div>
      <section className="relative overflow-hidden border-b border-line max-md:mt-4">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_70%_at_75%_20%,var(--gold-soft),transparent_70%)]"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-10 sm:px-6 sm:py-24 lg:grid-cols-[1fr_auto]">
          <div>
            <p className="eyebrow">For catechumens, parish groups and households</p>
            <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[1.04] font-semibold tracking-tight text-balance sm:text-7xl">
              Read the <span className="text-wine italic">Holy Fathers</span>, together
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-muted">{lib.site.description}</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link to={first ? `/lists/${first.id}` : '/lists'} className="btn-primary px-6 py-3 text-base">
                Begin reading <ArrowRight className="size-4" />
              </Link>
              <Link to="/together" className="btn-ghost px-6 py-3 text-base">
                <Users className="size-4" /> Start a book club
              </Link>
            </div>
          </div>
          <CrossEmblem className="order-first mx-auto w-28 drop-shadow-[0_24px_40px_rgb(74_16_24/0.35)] sm:w-48 lg:order-none lg:w-72" />
        </div>
        <Stats />
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Today className="mt-10 max-md:hidden" />

        <section className="mt-16" aria-label="How it works">
          <Steps items={STEPS} />
        </section>

        <section className="mt-20">
          <SectionHeading title="Reading lists" to="/lists" linkLabel="All reading lists" />
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {lists.map((l) => (
              <ReadingListCard key={l.id} list={l} />
            ))}
          </div>
        </section>

        <ReadTogether />

        <section className="mt-16 grid gap-4 sm:grid-cols-2">
          <ToolLink
            to="/search"
            icon={<Search className="size-5" />}
            title="Search the Fathers"
            text="Find any word or phrase across every text, and jump straight to the page."
          />
          <ToolLink
            to="/glossary"
            icon={<Languages className="size-5" />}
            title="Words of the faith"
            text={`A glossary of ${lib.glossary.length} terms you will meet: Theotokos, Logos, Holy Tradition and more.`}
          />
        </section>

        <Quote
          cite={
            <>
              St. Athanasius, <cite>On the Incarnation</cite> §54
            </>
          }
        >
          He, indeed, assumed humanity that we might become God.
        </Quote>

        <section className="mt-24">
          <SectionHeading title="In the library" to="/library" linkLabel="Full library" />
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            {lib.works.slice(0, 4).map((w) => (
              <WorkCard key={w.id} work={w} />
            ))}
          </div>
        </section>
      </div>
    </>
  )
}

function Stats() {
  const lib = useLibrary()
  const items = [
    [lib.works.length, 'works'],
    [lib.chapterCount, 'chapters'],
    [lib.readingLists.length, 'reading lists'],
    [lib.fathers.length, 'Fathers'],
  ] as const
  return (
    <div className="relative border-t border-line/70 bg-surface/40">
      <dl className="mx-auto grid max-w-6xl grid-cols-4 divide-x divide-line/70 px-4 sm:px-6">
        {items.map(([n, label]) => (
          <div key={label} className="flex flex-col items-center py-4 sm:flex-row sm:justify-center sm:gap-2">
            <dd className="font-display text-2xl font-semibold text-wine lining-nums tabular-nums sm:text-3xl">{n}</dd>
            <dt className="text-xs text-muted sm:text-sm">{label}</dt>
          </div>
        ))}
      </dl>
    </div>
  )
}

function ToolLink({ to, icon, title, text }: { to: string; icon: ReactNode; title: string; text: string }) {
  return (
    <Link to={to} className="card group flex items-start gap-4 p-6 transition hover:border-gold/60">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-wine-soft text-wine">{icon}</span>
      <span>
        <span className="block font-display text-xl font-semibold group-hover:text-wine">{title}</span>
        <span className="mt-1 block text-sm leading-relaxed text-muted">{text}</span>
      </span>
      <ArrowRight className="ml-auto size-4 shrink-0 self-center text-muted transition group-hover:translate-x-0.5 group-hover:text-wine" />
    </Link>
  )
}

/** The book club itself: an invitation to read with others. */
function ReadTogether() {
  return (
    <section className="relative mt-20 overflow-hidden rounded-3xl bg-gradient-to-br from-[#7c1f2c] to-[#3a0c13] px-6 py-10 text-[#f6ead0] shadow-xl sm:px-12 sm:py-14">
      <BookClubMark className="pointer-events-none absolute -right-10 -bottom-12 h-72 text-[#e6c987]/10" />
      <div className="relative max-w-2xl">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#e6c987] uppercase">Read together</p>
        <h2 className="mt-3 font-display text-4xl leading-tight font-semibold text-balance sm:text-5xl">
          A book club for your parish, class or household
        </h2>
        <p className="mt-4 text-lg leading-relaxed text-pretty opacity-85">
          Choose a list and a day to begin, and send one link. Everyone follows the same plan week by week, prints
          the same handout of questions, and comes ready to talk. No sign-ups, nothing to install.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/together"
            className="btn bg-[#ecd196] px-6 py-3 text-base font-medium text-[#3a0c13] hover:bg-[#f6e6bd]"
          >
            Start a book club <ArrowRight className="size-4" />
          </Link>
          <Link to="/lists" className="btn px-6 py-3 text-base text-[#f6ead0] ring-1 ring-[#e6c987]/40 hover:bg-white/10">
            See the reading lists
          </Link>
        </div>
      </div>
    </section>
  )
}
