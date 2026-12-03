import { NotebookPen } from 'lucide-react'
import { useId, useState } from 'react'
import { setNote, useNotes } from '../../lib/notes'

/**
 * A private notebook for one reading, saved as you type. Remount with
 * `key={readingKey}` so the draft resets when the reading changes.
 */
export function ReflectionNotes({ readingKey, hasQuestions }: { readingKey: string; hasQuestions: boolean }) {
  const saved = useNotes()[readingKey] ?? ''
  const [draft, setDraft] = useState(saved)
  const id = useId()

  return (
    <section className="card mx-auto mt-12 max-w-3xl p-6 print:hidden" aria-labelledby={id}>
      <h2 id={id} className="flex items-center gap-2 font-display text-2xl font-semibold">
        <NotebookPen className="size-5 text-gold" /> Your reflections
      </h2>
      <p className="mt-1 text-sm text-muted">
        {hasQuestions
          ? 'Answer the questions above, or note anything that struck you.'
          : 'Note anything that struck you, or questions to bring to your catechist.'}
      </p>
      <textarea
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value)
          setNote(readingKey, e.target.value)
        }}
        rows={5}
        placeholder="Write here…"
        aria-labelledby={id}
        className="mt-4 w-full resize-y rounded-xl border border-line bg-paper px-4 py-3 font-serif text-lg leading-relaxed outline-none placeholder:text-muted/70 focus:border-gold"
      />
      <p className="mt-2 text-xs text-muted">
        {draft.trim() ? 'Saved in this browser.' : 'Notes are private and stay on this device.'}
      </p>
    </section>
  )
}
