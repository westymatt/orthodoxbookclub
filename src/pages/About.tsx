import { Link } from 'react-router'
import { PageHeader, PageTitle } from '../components/ui'
import { useLibrary } from '../data/context'

export function About() {
  const lib = useLibrary()
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <PageTitle>About</PageTitle>
      <PageHeader eyebrow={`About ${lib.site.title}`} title="Reading with the Church" />
      <div className="mt-8 space-y-5 text-lg leading-relaxed text-ink/85">
        <p>
          {lib.site.title} is a small library of writings by the Holy Fathers, arranged so that catechumens, parish
          study groups, and anyone wishing to know the Orthodox faith more deeply can read the essential texts in
          short, manageable portions, alone or together.
        </p>
        <p>
          A book club, because the Fathers are meant to be shared. They wrote as pastors to their flocks, and the
          Church has always read them together. Gather a few people,{' '}
          <Link to="/together" className="text-wine underline-offset-2 hover:underline">
            choose a list and a day
          </Link>
          , and read a few chapters a week.
        </p>
        <p>
          Each <Link to="/lists" className="text-wine underline-offset-2 hover:underline">reading list</Link> is a
          path through chosen chapters, with notes and questions to bring to your catechist. The{' '}
          <Link to="/library" className="text-wine underline-offset-2 hover:underline">library</Link> holds the
          complete texts, so you can always read a chapter in its context.
        </p>
        <p>
          The Fathers are best read slowly and prayerfully, within the life of the Church, and with the guidance
          of your priest. As St. Athanasius writes at the end of <em>On the Incarnation</em>, “anyone who wishes to
          understand the mind of the sacred writers must first cleanse his own life, and approach the saints by
          copying their deeds.”
        </p>
        <h2 className="pt-6 font-display text-3xl font-semibold">Your progress</h2>
        <p>
          There are no accounts and no tracking. The readings you mark as finished and the notes you write are
          remembered only in this browser on this device. From any reading list you can print a handout with its
          discussion questions, or export your notes to bring to your group or catechist.
        </p>
        <h2 className="pt-6 font-display text-3xl font-semibold">Texts and translations</h2>
        <p>
          The translator and source edition of each text are noted on its page in the library. Readings are shown
          directly from the PDF of that edition, page by page.
        </p>
        {lib.site.url && (
          <p className="text-base text-muted">
            {lib.site.title} lives at{' '}
            <a href={lib.site.url} className="text-wine underline-offset-2 hover:underline">
              {new URL(lib.site.url).host}
            </a>
            . It is free to read and free to share. To suggest a text or report a mistake,{' '}
            <Link to="/contact" className="text-wine underline-offset-2 hover:underline">
              write to us
            </Link>
            .
          </p>
        )}
      </div>
    </div>
  )
}
