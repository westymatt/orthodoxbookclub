import { BookOpen, ChevronDown } from 'lucide-react'
import { useLibrary } from '../data/context'
import { OrthodoxCross } from './OrthodoxCross'

/** Scripture passages to read alongside the Fathers. */
export function ScriptureRefs({ refs, className = '' }: { refs?: string[]; className?: string }) {
  if (!refs?.length) return null
  return (
    <p className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-sm ${className}`}>
      <span className="flex items-center gap-1.5 font-medium text-wine">
        <BookOpen className="size-4" /> With the Scriptures:
      </span>
      {refs.map((r, i) => (
        <span key={r} className="text-ink/80">
          {r}
          {i < refs.length - 1 && <span className="text-muted">;</span>}
        </span>
      ))}
    </p>
  )
}

/** The prayer before reading, folded away until wanted. */
export function PrayerBeforeReading({ className = '' }: { className?: string }) {
  const { prayer } = useLibrary()
  if (!prayer) return null
  return (
    <details className={`group card mx-auto max-w-3xl overflow-hidden ${className}`}>
      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3 text-sm text-muted transition select-none hover:text-ink [&::-webkit-details-marker]:hidden">
        <OrthodoxCross className="h-4 text-gold" />
        <span className="font-medium">{prayer.title}</span>
        <ChevronDown className="ml-auto size-4 transition group-open:rotate-180" />
      </summary>
      <p className="border-t border-line px-6 py-5 text-center font-serif text-lg leading-relaxed text-pretty italic">
        {prayer.text}
      </p>
    </details>
  )
}
