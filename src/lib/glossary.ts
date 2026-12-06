import type { GlossaryEntry } from '../types'

export type GlossarySegment = { text: string; entry?: GlossaryEntry }

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Build a function that finds glossary terms in a passage. Each entry is
 * linked at most once per passage (its first appearance); longer phrases win
 * over shorter ones. Forms that start with a capital letter match only with
 * that capital ("Word", not "word"); lowercase forms match any case.
 */
export function glossaryMatcher(entries: GlossaryEntry[]) {
  const forms = entries
    .flatMap((entry) => [entry.term, ...(entry.aliases ?? [])].map((form) => ({ form, entry })))
    .sort((a, b) => b.form.length - a.form.length)
  if (!forms.length) return (text: string, _used?: Set<string>): GlossarySegment[] => [{ text }]

  const patterns = forms.map(({ form }) => {
    const body = escape(form)
    return /^[A-Z]/.test(form) ? body : `(?i:${body})`
  })
  let re: RegExp
  try {
    // Inline case modifiers are recent JavaScript; fall back to case-insensitive capitals.
    re = new RegExp(`\\b(?:${patterns.map((p) => `(${p})`).join('|')})\\b`, 'g')
  } catch {
    re = new RegExp(`\\b(?:${forms.map(({ form }) => `(${escape(form)})`).join('|')})\\b`, 'g')
  }

  // `used` may be shared across passages, to explain each term only once in a longer reading.
  return (text: string, used: Set<string> = new Set()): GlossarySegment[] => {
    const out: GlossarySegment[] = []
    let pos = 0
    for (const m of text.matchAll(re)) {
      const group = m.slice(1).findIndex((g) => g !== undefined)
      const entry = forms[group]?.entry
      if (!entry || used.has(entry.id)) continue
      used.add(entry.id)
      if (m.index > pos) out.push({ text: text.slice(pos, m.index) })
      out.push({ text: m[0], entry })
      pos = m.index + m[0].length
    }
    if (pos < text.length) out.push({ text: text.slice(pos) })
    return out
  }
}
