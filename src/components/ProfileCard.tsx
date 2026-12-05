import { Check, UserRound } from 'lucide-react'
import { LITURGICAL, liturgicalGradient } from '../lib/liturgical'
import { COLORS, initial, profileLine, STAGES, updateProfile, type Profile } from '../lib/profile'
import type { CoverColor } from '../types'
import { OrthodoxCross } from './OrthodoxCross'

const COLOR_NAMES: Record<CoverColor, string> = {
  wine: 'Wine',
  gold: 'Gold',
  green: 'Green',
  blue: 'Blue',
  purple: 'Purple',
}

/** The reader's avatar: their initial on their chosen colour. */
export function Monogram({ profile, className = '' }: { profile: Profile; className?: string }) {
  const letter = initial(profile)
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full font-display font-semibold text-white ${className}`}
      style={{ background: LITURGICAL[profile.color][0] }}
      aria-hidden
    >
      {letter || <UserRound className="size-[45%]" />}
    </span>
  )
}

/** The top of the profile page: who the reader is, as the site will show it, with a colour to choose. */
export function ProfileCard({ profile }: { profile: Profile }) {
  const name = profile.name.trim()
  const stage = STAGES.find((s) => s.id === profile.stage)?.label
  const details = [profile.patron.trim(), stage, profile.parish.trim()].filter(Boolean)
  const line = profileLine(profile)

  return (
    <section className="card overflow-hidden" aria-label="Your profile card">
      <div className="relative h-28 overflow-hidden sm:h-32" style={liturgicalGradient(profile.color)}>
        <OrthodoxCross variant="budded" className="absolute -top-4 right-6 h-44 text-white/10" />
      </div>
      <div className="px-6 pb-6 sm:px-8">
        <Monogram profile={profile} className="relative -mt-12 size-24 border-4 border-surface text-5xl shadow-sm" />
        <h2 className={`mt-3 font-display text-3xl font-semibold ${name ? '' : 'text-muted'}`}>{name || 'Your name'}</h2>
        <p className="mt-1 text-sm text-muted">
          {details.length ? details.join(' · ') : 'Add your patron saint, parish and where you are on the way.'}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4 text-sm">
          <p className="min-w-0">
            <span className="text-muted">On handouts and notes: </span>
            {line ? <span className="font-medium">{line}</span> : <em className="text-muted">nothing yet</em>}
          </p>
          <div className="flex items-center gap-2" role="radiogroup" aria-label="Card colour">
            {COLORS.map((c) => {
              const on = profile.color === c
              return (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={COLOR_NAMES[c]}
                  title={COLOR_NAMES[c]}
                  onClick={() => updateProfile({ color: c })}
                  className={`grid size-7 place-items-center rounded-full transition ${
                    on ? 'ring-2 ring-gold ring-offset-2 ring-offset-surface' : 'hover:scale-110'
                  }`}
                  style={liturgicalGradient(c)}
                >
                  {on && <Check className="size-3.5 text-white" />}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
