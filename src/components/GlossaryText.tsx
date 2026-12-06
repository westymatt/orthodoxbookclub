import { useId, useMemo } from 'react'
import { Link } from 'react-router'
import { useLibrary } from '../data/context'
import { glossaryMatcher, type GlossarySegment } from '../lib/glossary'

/**
 * Renders a passage with glossary terms underlined. Each term opens a small
 * definition (a native popover: light-dismiss and Escape come for free).
 */
export function GlossaryText({ children, segments }: { children?: string; segments?: GlossarySegment[] }) {
  const { glossary } = useLibrary()
  const match = useMemo(() => glossaryMatcher(glossary), [glossary])
  const base = useId()

  return (
    <>
      {(segments ?? match(children ?? '')).map((seg, i) => {
        if (!seg.entry) return seg.text
        const id = `${base}-${i}`
        return (
          <span key={i}>
            <button
              type="button"
              popoverTarget={id}
              className="cursor-help underline decoration-gold/60 decoration-dotted underline-offset-4 hover:decoration-gold"
            >
              {seg.text}
            </button>
            <span
              id={id}
              popover="auto"
              className="anchored-pop w-72 font-sans not-italic rounded-xl border border-line bg-surface p-4 text-left text-sm leading-relaxed text-ink shadow-xl"
            >
              <span className="block font-display text-lg font-semibold">{seg.entry.term}</span>
              <span className="mt-1 block text-ink/80">{seg.entry.definition}</span>
              <Link to={`/glossary#${seg.entry.id}`} className="mt-2 inline-block text-xs text-wine hover:underline">
                Open the glossary
              </Link>
            </span>
          </span>
        )
      })}
    </>
  )
}
