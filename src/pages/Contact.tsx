import { BookOpenCheck, Bug, Church, ListPlus, Mail } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader, PageTitle } from '../components/ui'
import { useLibrary } from '../data/context'

const TOPICS = [
  {
    icon: BookOpenCheck,
    title: 'A correction',
    text: 'A wrong page range, a typo in a note, or a question that could be put better. Tell us the reading and what you noticed.',
  },
  {
    icon: ListPlus,
    title: 'A reading list or text',
    text: 'A list you have used with a class, or a public-domain translation of a Father you would like to see in the library.',
  },
  {
    icon: Church,
    title: 'Your parish or group',
    text: 'If you use the site with catechumens or a study group, we would be glad to hear how, and what would help.',
  },
  {
    icon: Bug,
    title: 'Something not working',
    text: 'Say which page, and which browser and device you were using.',
  },
]

export function Contact() {
  const { site } = useLibrary()
  const email = site.email ?? ''

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <PageTitle>Contact</PageTitle>
      <PageHeader eyebrow="Contact" title="Write to us">
        {site.title} is a small, free project. We read every message, though a reply may take a few days.
      </PageHeader>

      {email && (
        <div className="card mt-10 flex flex-col items-start gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-wine-soft text-wine">
            <Mail className="size-5" />
          </span>
          <div className="flex-1">
            <p className="text-sm text-muted">Email</p>
            <p className="font-display text-2xl font-semibold break-all sm:text-3xl">{email}</p>
          </div>
          <a href={`mailto:${email}?subject=${encodeURIComponent(site.title)}`} className="btn-primary">
            <Mail className="size-4" /> Send an email
          </a>
        </div>
      )}

      <h2 className="mt-14 font-display text-3xl font-semibold">What to write about</h2>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {TOPICS.map((t) => (
          <li key={t.title} className="rounded-2xl border border-line/80 p-6">
            <t.icon className="size-6 text-wine" />
            <h3 className="mt-3 font-display text-xl font-semibold">{t.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{t.text}</p>
          </li>
        ))}
      </ul>

      <p className="mt-12 rounded-2xl bg-gold-soft/50 p-5 text-sm leading-relaxed">
        <strong>Please do not send questions of conscience or confession.</strong> Those belong with your priest. For
        questions about the faith that come up in your reading, your catechist or priest is the best guide; the{' '}
        <Link to="/together" className="text-wine hover:underline">
          book club guide
        </Link>{' '}
        suggests how to gather them.
      </p>

      <p className="mt-6 text-sm text-muted">
        This site collects nothing about you. Your profile, progress and notes stay in your own browser, and are
        never sent to us. Writing an email is the only way we will know you were here.
      </p>
    </div>
  )
}
