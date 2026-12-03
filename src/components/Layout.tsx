import { Moon, Search, Sun, UserRound } from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router'
import { useLibrary } from '../data/context'
import { isTyping } from '../lib/dom'
import { toggleTheme, usePreferences, useTheme } from '../lib/preferences'
import { useProfile } from '../lib/profile'
import { BookClubMark, OrthodoxCross } from './OrthodoxCross'

const NAV = [
  { to: '/lists', label: 'Reading Lists', short: 'Lists' },
  { to: '/library', label: 'Library', short: 'Library' },
  { to: '/glossary', label: 'Glossary', short: 'Glossary' },
  { to: '/together', label: 'Read Together', short: 'Together' },
]

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3 py-1.5 transition-colors ${isActive ? 'bg-wine-soft text-wine' : 'text-muted hover:text-ink'}`

const iconClass = ({ isActive }: { isActive: boolean }) =>
  `grid size-9 place-items-center rounded-full transition ${
    isActive ? 'bg-wine-soft text-wine' : 'text-muted hover:bg-surface-2 hover:text-ink'
  }`

export function Layout() {
  const { site } = useLibrary()
  const theme = useTheme()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  // Focus mode hides the site chrome, but only while reading.
  const focus = usePreferences().focus && pathname.startsWith('/read/')

  // "/" opens search from anywhere, as on many sites.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return
      e.preventDefault()
      navigate('/search')
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [navigate])

  return (
    <div className="flex min-h-dvh flex-col" data-focus={focus || undefined}>
      <a
        href="#main"
        onClick={(e) => {
          // A plain #main would be read as a route by the hash router.
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
        className="sr-only z-50 rounded-full bg-wine px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      {!focus && (
        <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur-md print:hidden">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
            <Link to="/" className="flex items-center gap-3" aria-label={`${site.title}, home`}>
              <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-[#8a2633] to-[#561520] shadow-sm ring-1 ring-[#d7b46a]/40">
                <BookClubMark className="h-7 text-[#ecd196]" />
              </span>
              <Wordmark />
            </Link>
            <nav className="ml-auto flex items-center gap-1 text-sm" aria-label="Main">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} className={(s) => `${navClass(s)} hidden md:block`}>
                  {n.label}
                </NavLink>
              ))}
              <span className="mx-1 hidden h-5 w-px bg-line md:block" />
              <NavLink to="/search" className={iconClass} aria-label="Search the texts" title="Search  ( / )">
                <Search className="size-[18px]" />
              </NavLink>
              <NavLink to="/me" end={false} className={iconClass} aria-label="My reading" title="My reading">
                <Avatar />
              </NavLink>
              <button
                onClick={toggleTheme}
                className={iconClass({ isActive: false })}
                aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
                title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
              >
                {theme === 'dark' ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
              </button>
            </nav>
          </div>
          <nav className="flex justify-center gap-1 border-t border-line/60 py-1.5 text-sm md:hidden" aria-label="Main">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className={navClass}>
                {n.short}
              </NavLink>
            ))}
          </nav>
        </header>
      )}

      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>

      {!focus && <Footer />}
      <ScrollRestoration />
    </div>
  )
}

/** The reader's initial, once they have given their name in their profile. */
function Avatar() {
  const initial = useProfile().name.trim()[0]?.toUpperCase()
  return initial ? (
    <span className="grid size-7 place-items-center rounded-full bg-gold font-display text-base font-semibold text-white dark:text-paper">
      {initial}
    </span>
  ) : (
    <UserRound className="size-[18px]" />
  )
}

/** "ORTHODOX" set small above "Book Club": the site's name as a two-line lockup. */
function Wordmark() {
  const { site } = useLibrary()
  const [first, ...rest] = site.title.split(' ')
  if (!rest.length) return <span className="font-display text-xl font-semibold tracking-tight">{site.title}</span>
  return (
    <span className="leading-none">
      <span className="block text-[10px] font-semibold tracking-[0.32em] text-gold uppercase">{first}</span>
      <span className="mt-0.5 block font-display text-[1.6rem] leading-none font-semibold tracking-tight">
        {rest.join(' ')}
      </span>
    </span>
  )
}

function Footer() {
  const { site } = useLibrary()
  return (
    <footer className="mt-28 border-t border-line bg-surface/50 print:hidden">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 text-sm sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <BookClubMark className="h-9 text-gold" />
            <Wordmark />
          </div>
          <p className="mt-4 max-w-sm font-serif text-base leading-relaxed text-muted italic">
            “Through the prayers of our holy Fathers, Lord Jesus Christ our God, have mercy on us and save us.”
          </p>
        </div>
        <div>
          <p className="eyebrow">Explore</p>
          <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2">
            {[
              ...NAV,
              { to: '/search', label: 'Search' },
              { to: '/me', label: 'My reading' },
              { to: '/me/profile', label: 'Profile' },
              { to: '/about', label: 'About' },
              { to: '/contact', label: 'Contact' },
            ].map(
              (n) => (
                <li key={n.to}>
                  <Link to={n.to} className="text-muted hover:text-wine">
                    {n.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </div>
        <div>
          <p className="eyebrow">Your reading</p>
          <p className="mt-3 leading-relaxed text-muted">
            Progress and notes are kept privately in this browser. Nothing is sent anywhere.{' '}
            <Link to="/me" className="text-wine hover:underline">
              Back up or move them
            </Link>
            .
          </p>
          {site.email && (
            <p className="mt-3 text-muted">
              Questions or corrections:{' '}
              <a href={`mailto:${site.email}`} className="text-wine hover:underline">
                {site.email}
              </a>
            </p>
          )}
        </div>
      </div>
      <div className="border-t border-line/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-5 text-xs text-muted">
          <p className="flex items-center gap-2">
            <OrthodoxCross className="h-3.5 text-gold" />
            {site.url ? new URL(site.url).host : site.title} · {site.tagline}
          </p>
          <p>Free to read, with no accounts and no tracking.</p>
        </div>
      </div>
    </footer>
  )
}
