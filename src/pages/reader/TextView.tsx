import { FileText } from 'lucide-react'
import { Fragment, use, useEffect, useMemo } from 'react'
import { workText } from '../../data/text'
import { chapterText } from '../../lib/chapterText'
import { useTextSize } from '../../lib/preferences'
import { highlight } from '../../lib/search'
import type { Chapter, TextPage, TextParagraph, Work } from '../../types'

/**
 * The chapter as reflowed text, read from the extracted text of the PDF.
 * Suspends while the text loads; calls `onUnavailable` if the work has no extracted text.
 */
export function TextView({
  work,
  chapterId,
  start,
  end,
  terms,
  onRendered,
  onUnavailable,
}: {
  work: Work
  chapterId: string
  start: number
  end: number
  terms: string[]
  onRendered?: () => void
  onUnavailable: () => void
}) {
  const text = use(workText(work.id))
  const { size } = useTextSize()
  const content = useMemo(
    () => (text ? chapterText(text, work, chapterId, start, end) : null),
    [text, work, chapterId, start, end],
  )
  const blocks = useMemo(
    () => (content ? toBlocks(content.pages, work.chapters.find((c) => c.id === chapterId)) : []),
    [content, work, chapterId],
  )

  useEffect(() => {
    if (!content) onUnavailable()
    else onRendered?.()
  }, [content, onRendered, onUnavailable])

  if (!content) return null

  return (
    <div className="mx-auto mt-10 max-w-[40rem]">
      <p className="mb-8 flex items-start gap-2 rounded-xl bg-surface-2/60 px-4 py-2.5 text-xs leading-relaxed text-muted">
        <FileText className="mt-0.5 size-3.5 shrink-0" />
        <span>
          Text taken from the PDF and set for easier reading. Footnotes are left out; switch to Pages to see the
          original layout.
          {!content.trimmed.start && ' This reading may begin partway through the first page shown.'}
        </span>
      </p>

      <div className="reading-text font-serif leading-[1.75] text-ink" style={{ fontSize: size }}>
        {blocks.map((b, i) => (
          <Block key={i} block={b} terms={terms} />
        ))}
      </div>
    </div>
  )
}

interface Part {
  page: number
  text: string
  /** This part is the first text on its page: show a page marker before it. */
  pageStart: boolean
}
interface BlockData {
  p: TextParagraph
  parts: Part[]
}

const same = (a: string, b: string) => a.toLowerCase().replace(/\W+/g, ' ').trim() === b.toLowerCase().replace(/\W+/g, ' ').trim()

/**
 * Join the pages into one flow: a paragraph that runs over a page break becomes
 * one paragraph with an inline page marker, as in a printed book.
 */
function toBlocks(pages: TextPage[], chapter?: Chapter): BlockData[] {
  const blocks: BlockData[] = []
  for (const page of pages) {
    page.paragraphs.forEach((p, i) => {
      const part = { page: page.page, text: p.text, pageStart: i === 0 }
      const prev = blocks.at(-1)
      if (i === 0 && page.continues && prev && prev.p.kind !== 'heading') prev.parts.push(part)
      else blocks.push({ p, parts: [part] })
    })
  }
  // The book's own chapter heading (or title line) repeats the title shown above: drop it,
  // keeping its page marker for the next block.
  while (blocks.length > 1 && chapter && blocks[0].p.section === undefined && blocks[0].p.kind !== 'quote') {
    const text = blocks[0].p.text
    if (!same(text, chapter.label) && !same(text, chapter.title)) break
    const [dropped] = blocks.splice(0, 1)
    if (dropped.parts[0].pageStart) blocks[0].parts[0] = { ...blocks[0].parts[0], pageStart: true }
  }
  return blocks
}

function PageMark({ page }: { page: number }) {
  return (
    <span
      data-page={page}
      className="absolute -left-20 hidden w-14 scroll-mt-32 pt-1 select-none text-right font-sans text-[11px] leading-none font-normal text-muted/80 not-italic tabular-nums lg:inline-block"
      aria-hidden
    >
      p. {page}
    </span>
  )
}

function Block({ block, terms }: { block: BlockData; terms: string[] }) {
  const { p, parts } = block
  if (p.kind === 'heading') {
    return (
      <h3 className="relative mt-10 mb-4 text-center font-display text-[0.95em] font-semibold tracking-[0.18em] text-gold uppercase">
        {parts[0].pageStart && <PageMark page={parts[0].page} />}
        {p.text}
      </h3>
    )
  }
  // Show the section number as a figure: "(12) Text" / "12. Text".
  const m = p.section !== undefined ? parts[0].text.match(/^(\(\d+\)|\d+\.)\s*/) : null
  const cls = p.kind === 'quote' ? 'my-4 border-l-2 border-gold/40 pl-5 text-[0.92em] italic text-ink/85' : 'mt-[0.9em]'

  return (
    <p className={`relative text-pretty ${cls}`}>
      {parts.map((part, k) => (
        <Fragment key={k}>
          {k > 0 && ' '}
          {part.pageStart && <PageMark page={part.page} />}
          {k === 0 && m && (
            <span className="mr-2 font-display font-semibold text-gold not-italic lining-nums" aria-label={`Section ${p.section}`}>
              {p.section}
            </span>
          )}
          <Highlighted text={k === 0 && m ? part.text.slice(m[0].length) : part.text} terms={terms} page={part.page} />
        </Fragment>
      ))}
    </p>
  )
}

function Highlighted({ text, terms, page }: { text: string; terms: string[]; page: number }) {
  if (!terms.length) return text
  return highlight(text, terms).map((s, i) =>
    s.match ? (
      <mark key={i} data-hit={page} className="rounded-sm bg-gold/30 px-0.5 text-ink">
        {s.text}
      </mark>
    ) : (
      s.text
    ),
  )
}
