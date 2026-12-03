import { asRecord, createPersistentStore, useStore } from './store'

/** Personal reflections, keyed by reading key ("workId/chapterId"). Kept only in this browser. */
export type NotesState = Record<string, string>

export const NOTES_KEY = 'early-fathers:notes:v1'

const store = createPersistentStore<NotesState>(
  NOTES_KEY,
  () => ({}),
  (raw) => asRecord(raw) as NotesState,
)

export const useNotes = () => useStore(store)

export function setNote(key: string, text: string) {
  store.set((s) => {
    const next = { ...s }
    if (text.trim()) next[key] = text
    else delete next[key]
    return next
  })
}

/** Readings with notes, written out as Markdown with their questions. */
export function notesMarkdown(
  title: string,
  subtitle: string,
  groups: { heading?: string; items: { title: string; work: string; questions?: string[]; note: string }[] }[],
): string {
  const lines = [`# ${title}`, '', subtitle, '']
  for (const g of groups) {
    if (!g.items.length) continue
    if (g.heading) lines.push(`## ${g.heading}`, '')
    for (const r of g.items) {
      lines.push(`### ${r.title}`, `*${r.work}*`, '')
      if (r.questions?.length) lines.push(...r.questions.map((q) => `- ${q}`), '')
      lines.push(r.note.trim(), '')
    }
  }
  return lines.join('\n')
}
