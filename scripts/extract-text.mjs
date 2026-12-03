#!/usr/bin/env node
// Extracts the text of every PDF in the library into public/data/text/<workId>.json.
// The reader's text view and the full-text search use these files.
// Runs automatically before `npm run dev` and `npm run build`; files are only
// regenerated when the PDF is newer than the existing output.
//
//   npm run extract-text            # only what changed
//   npm run extract-text -- --force # everything
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { bodySize, continues, pageParagraphs } from './lib/text.mjs'

const PUBLIC = join(import.meta.dirname, '..', 'public')
const DATA = join(PUBLIC, 'data')
const OUT = join(DATA, 'text')
const force = process.argv.includes('--force')
const VERSION = 1

const manifest = JSON.parse(readFileSync(join(DATA, 'library.json'), 'utf8'))
mkdirSync(OUT, { recursive: true })

for (const rel of manifest.works) {
  const work = JSON.parse(readFileSync(join(DATA, rel), 'utf8'))
  const pdf = join(PUBLIC, work.pdf)
  const out = join(OUT, `${work.id}.json`)
  if (!existsSync(pdf)) {
    console.warn(`⚠ ${work.id}: PDF not found (${work.pdf}), skipped`)
    continue
  }
  if (!force && existsSync(out) && statSync(out).mtimeMs > statSync(pdf).mtimeMs) {
    const existing = JSON.parse(readFileSync(out, 'utf8'))
    if (existing.version === VERSION) continue
  }

  const task = getDocument({ data: new Uint8Array(readFileSync(pdf)), verbosity: 0 })
  const doc = await task.promise
  const raw = []
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n)
    raw.push((await page.getTextContent()).items.filter((i) => 'str' in i))
  }
  await task.destroy()

  // One body size for the whole book is steadier than per page.
  const body = bodySize(raw.flat())
  const pages = []
  raw.forEach((items, i) => {
    const paragraphs = pageParagraphs(items, body)
    const entry = { page: i + 1, paragraphs }
    if (continues(pages[i - 1]?.paragraphs, paragraphs)) entry.continues = true
    pages.push(entry)
  })

  writeFileSync(out, JSON.stringify({ version: VERSION, work: work.id, pages }))
  const words = pages.reduce((n, p) => n + p.paragraphs.reduce((m, q) => m + q.text.split(' ').length, 0), 0)
  console.log(`✓ text: ${work.id} (${pages.length} pages, ${words} words)`)
}
