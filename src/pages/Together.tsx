import { CalendarDays, Coffee, HandHeart, Link2, MessageCircleQuestion, Printer, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { BookClubMark } from '../components/OrthodoxCross'
import { ShareButton } from '../components/ShareButton'
import { Ornament, PageHeader, PageTitle, SectionHeading } from '../components/ui'
import { useLibrary } from '../data/context'
import { listDuration } from '../lib/liturgical'
import { inviteUrl, longDate, nextWeekday } from '../lib/invite'
import { today } from '../lib/plan'

const STEPS = [
  {
    icon: CalendarDays,
    title: 'Choose a list and a day',
    text: 'Pick a reading list and the date of your first meeting. Weekly lists suit a parish group; the daily one suits a family or a fast.',
  },
  {
    icon: Link2,
    title: 'Send the invite',
    text: 'Everyone who opens the link joins the same plan, and sees the same “this week” as you.',
  },
  {
    icon: Printer,
    title: 'Print the handout',
    text: 'Each list prints as a handout with every reading and its discussion questions, with room to write.',
  },
  {
    icon: Coffee,
    title: 'Meet and talk',
    text: 'An hour is enough. Read the week’s chapters beforehand, then gather to pray and discuss them.',
  },
]

/** A simple order for a meeting, with rough timings. */
const ORDER = [
  {
    time: '5 min',
    title: 'Open with prayer',
    text: 'Stand together and pray, before an icon if you have one.',
    prayer:
      'O Heavenly King, Comforter, the Spirit of Truth, who art everywhere present and fillest all things, Treasury of blessings and Giver of life: come and abide in us, and cleanse us from every impurity, and save our souls, O Good One.',
  },
  {
    time: '10 min',
    title: 'Read a passage aloud',
    text: 'One person reads a page or two from the week’s chapters, slowly. The Fathers were written to be heard.',
  },
  {
    time: '30 min',
    title: 'Discuss',
    text: 'Begin by asking each person what struck them, then take the discussion questions in turn. Look up the week’s Scripture readings together.',
  },
  {
    time: '10 min',
    title: 'Gather what you learned',
    text: 'Note the questions you could not answer, to bring to your priest or catechist. Agree on next week’s reading.',
  },
  {
    time: '5 min',
    title: 'Close with prayer',
    text: 'Remember one another, and the catechumens among you, by name.',
    prayer: 'Through the prayers of our holy Fathers, Lord Jesus Christ our God, have mercy on us and save us. Amen.',
  },
]

const TIPS = [
  'You do not need to be an expert. A leader keeps time, asks the questions and makes sure everyone is heard.',
  'Bring hard questions to your priest. The group reads within the Church, not in place of it.',
  'Let a silence last. People often need a moment before they say what matters.',
  'If someone has fallen behind, they are still welcome. Reading aloud together lets everyone take part.',
  'Keep the rhythm of the Church year: pause for great feasts, and choose shorter readings in Holy Week.',
]

export function Together() {
  const lib = useLibrary()

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <PageTitle>Read together</PageTitle>
      <div className="grid items-end gap-10 lg:grid-cols-[1fr_auto]">
        <PageHeader eyebrow="Read together" title="Start a book club">
          The Fathers wrote for the Church, and they are best read with others: a catechism class, a parish group,
          a household, or two friends after the Liturgy. Everything you need is here, and it costs nothing.
        </PageHeader>
        <BookClubMark className="hidden h-32 text-gold/70 lg:block" />
      </div>

      <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <li key={s.title} className="relative rounded-2xl border border-line/80 p-6">
            <span className="absolute top-5 right-6 font-display text-4xl text-gold/30 lining-nums">{i + 1}</span>
            <s.icon className="size-6 text-wine" />
            <h2 className="mt-4 font-display text-xl font-semibold">{s.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.text}</p>
          </li>
        ))}
      </ol>

      <InviteBuilder />

      <div className="mt-20 grid gap-14 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <SectionHeading title="An order for meeting" />
          <ol className="mt-6 space-y-6 border-l border-gold/40 pl-6">
            {ORDER.map((step) => (
              <li key={step.title} className="relative">
                <span className="absolute top-1.5 -left-[31px] size-3 rounded-full border-2 border-gold bg-paper" />
                <p className="flex items-baseline gap-3">
                  <span className="font-display text-xl font-semibold">{step.title}</span>
                  <span className="text-xs text-muted tabular-nums">{step.time}</span>
                </p>
                <p className="mt-1 leading-relaxed text-ink/80">{step.text}</p>
                {step.prayer && (
                  <blockquote className="mt-3 rounded-xl bg-gold-soft/50 px-4 py-3 font-serif text-lg leading-relaxed text-pretty italic">
                    {step.prayer}
                  </blockquote>
                )}
              </li>
            ))}
          </ol>
        </section>

        <aside className="space-y-8">
          <section className="card p-6">
            <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
              <HandHeart className="size-5 text-wine" /> For those leading
            </h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-ink/80">
              {TIPS.map((tip) => (
                <li key={tip} className="flex gap-3">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold" />
                  {tip}
                </li>
              ))}
            </ul>
          </section>
          <section className="card p-6">
            <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
              <MessageCircleQuestion className="size-5 text-wine" /> Private by design
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink/80">
              There are no sign-ups and no group accounts. Each member’s progress and notes stay in their own
              browser; the invite carries only the list and the start date. Members can{' '}
              <Link to="/me" className="text-wine hover:underline">
                export their notes
              </Link>{' '}
              to share with the group if they wish.
            </p>
          </section>
        </aside>
      </div>

      <figure className="mx-auto mt-24 max-w-3xl text-center">
        <Ornament />
        <blockquote className="mt-8 font-serif text-2xl leading-relaxed text-balance italic sm:text-3xl">
          “For where two or three are gathered together in my name, there am I in the midst of them.”
        </blockquote>
        <figcaption className="mt-4 text-sm text-muted">Matthew 18:20</figcaption>
      </figure>

      <p className="mt-16 text-center text-sm text-muted">
        {lib.readingLists.length} reading lists to choose from.{' '}
        <Link to="/lists" className="text-wine hover:underline">
          Browse them all
        </Link>
      </p>
    </div>
  )
}

/** Choose a list and a first meeting date; get a link to send to the group. */
function InviteBuilder() {
  const lib = useLibrary()
  const [listId, setListId] = useState(lib.readingLists[0]?.id ?? '')
  // Default to the coming Sunday: many groups meet after the Liturgy.
  const [start, setStart] = useState(() => nextWeekday(today(), 0))
  const list = lib.readingList(listId)
  if (!list) return null
  const url = inviteUrl(location.href, list.id, start)
  const unit = list.pace === 'daily' ? 'day' : 'week'
  const field = 'w-full rounded-xl border border-line bg-surface px-3 py-2 outline-none focus:border-gold'

  return (
    <section className="card mt-12 overflow-hidden" aria-labelledby="invite">
      <div className="grid lg:grid-cols-[1fr_1.1fr]">
        <div className="p-6 sm:p-8">
          <p className="eyebrow flex items-center gap-2">
            <Users className="size-4" /> Make an invitation
          </p>
          <h2 id="invite" className="mt-2 font-display text-3xl font-semibold">
            Who is reading what, and when?
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              <span className="mb-1.5 block font-medium">Reading list</span>
              <select className={field} value={listId} onChange={(e) => setListId(e.target.value)}>
                {lib.readingLists.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="mb-1.5 block font-medium">First meeting</span>
              <input type="date" className={field} value={start} onChange={(e) => e.target.value && setStart(e.target.value)} />
            </label>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-6 border-t border-line bg-surface-2/60 p-6 sm:p-8 lg:border-t-0 lg:border-l">
          <div>
            <p className="text-sm text-muted">Your invitation</p>
            <p className="mt-2 font-serif text-xl leading-relaxed text-pretty">
              Read <em>{list.title}</em> with us, one section a {unit} for {listDuration(list)},
              beginning {longDate(start)}.
            </p>
            <p className="mt-3 truncate rounded-lg bg-paper px-3 py-2 font-mono text-xs text-muted" title={url}>
              {url}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ShareButton
              url={url}
              title={list.title}
              text={`Read “${list.title}” with us, beginning ${longDate(start)}.`}
              className="btn-primary"
            />
            <Link to={`/lists/${list.id}?start=${start}`} className="btn-ghost">
              Open the list
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
