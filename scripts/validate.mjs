#!/usr/bin/env node
// Checks every JSON file in public/data against the PDFs it points to:
//   - all files listed in library.json exist and parse
//   - ids are unique, authors exist, PDFs exist
//   - chapter page ranges are within the PDF
//   - every reading-list entry points at a real work and chapter
//   - list level, pace, colour, stages and Scripture fields are well formed
//   - glossary entries are unique and their cross-references resolve
//   - patron saints have unique ids, real MM-DD feasts and known Fathers
// Usage: npm run validate
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

const PUBLIC = join(import.meta.dirname, '..', 'public')
const DATA = join(PUBLIC, 'data')
let glossaryCount = 0
const errors = []
const warnings = []
const err = (m) => errors.push(m)
const warn = (m) => warnings.push(m)

function readJson(rel) {
  const path = join(DATA, rel)
  if (!existsSync(path)) return err(`missing file: data/${rel}`)
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (e) {
    err(`invalid JSON in data/${rel}: ${e.message}`)
  }
}

async function pdfPages(path) {
  const task = getDocument({ data: new Uint8Array(readFileSync(path)), verbosity: 0 })
  const doc = await task.promise
  const n = doc.numPages
  await task.destroy()
  return n
}

const manifest = readJson('library.json')
if (!manifest) finish()

const fathers = readJson(manifest.fathers) ?? []
const fatherIds = new Set()
for (const f of fathers) {
  if (!f.id || !f.name) err(`fathers: entry without id/name: ${JSON.stringify(f)}`)
  if (fatherIds.has(f.id)) err(`fathers: duplicate id "${f.id}"`)
  fatherIds.add(f.id)
}

const COLORS = ['wine', 'gold', 'green', 'blue', 'purple']
const works = new Map()
for (const rel of manifest.works) {
  const w = readJson(rel)
  if (!w) continue
  const where = `data/${rel}`
  if (works.has(w.id)) err(`${where}: duplicate work id "${w.id}"`)
  works.set(w.id, w)
  if (!fatherIds.has(w.author)) err(`${where}: author "${w.author}" is not in ${manifest.fathers}`)
  if (w.color && !COLORS.includes(w.color)) err(`${where}: color must be one of ${COLORS.join(', ')}`)
  if (w.wordsPerPage !== undefined && !(w.wordsPerPage > 0)) err(`${where}: wordsPerPage must be a positive number`)
  if (w.pageMargin !== undefined && !(w.pageMargin >= 0 && w.pageMargin < 0.3))
    err(`${where}: pageMargin must be a fraction of the page width from 0 to 0.3`)
  const pdf = join(PUBLIC, w.pdf ?? '')
  if (!w.pdf || !existsSync(pdf)) {
    err(`${where}: PDF not found: public/${w.pdf}`)
    continue
  }
  const pages = await pdfPages(pdf)
  if (w.pageCount && w.pageCount !== pages) warn(`${where}: pageCount is ${w.pageCount} but the PDF has ${pages} pages`)
  const seen = new Set()
  for (const c of w.chapters ?? []) {
    const at = `${where} chapter "${c.id}"`
    if (seen.has(c.id)) err(`${at}: duplicate chapter id`)
    seen.add(c.id)
    if (!c.title || !c.label) err(`${at}: needs "label" and "title"`)
    if (!Number.isInteger(c.startPage) || !Number.isInteger(c.endPage)) err(`${at}: startPage/endPage must be integers`)
    else if (c.startPage < 1 || c.endPage > pages || c.startPage > c.endPage)
      err(`${at}: pages ${c.startPage}–${c.endPage} are outside 1–${pages}`)
  }
}

const LEVELS = ['Introductory', 'Intermediate', 'Advanced']
const PACES = ['weekly', 'daily']
const STAGES = ['inquirer', 'catechumen', 'orthodox']

if (manifest.site?.email && !/^[^@\s]+@[^@\s]+\.[a-z]+$/i.test(manifest.site.email))
  err('library.json: site.email is not an email address')
if (manifest.prayer && (!manifest.prayer.title || !manifest.prayer.text))
  err('library.json: "prayer" needs "title" and "text"')

if (manifest.glossary) {
  const glossary = readJson(manifest.glossary) ?? []
  const where = `data/${manifest.glossary}`
  if (!Array.isArray(glossary)) err(`${where}: must be an array of entries`)
  else {
    glossaryCount = glossary.length
    const ids = new Set()
    const forms = new Map()
    for (const g of glossary) {
      if (!g.id || !g.term || !g.definition) err(`${where}: entry needs id, term and definition: ${JSON.stringify(g).slice(0, 80)}`)
      if (ids.has(g.id)) err(`${where}: duplicate id "${g.id}"`)
      ids.add(g.id)
      for (const form of [g.term, ...(g.aliases ?? [])]) {
        const other = forms.get(form)
        if (other && other !== g.id) warn(`${where}: "${form}" is used by both "${other}" and "${g.id}"`)
        forms.set(form, g.id)
      }
    }
    for (const g of glossary)
      for (const r of g.related ?? []) if (!ids.has(r)) err(`${where}: "${g.id}" refers to unknown entry "${r}"`)
  }
}

if (manifest.saints) {
  const saints = readJson(manifest.saints) ?? []
  const where = `data/${manifest.saints}`
  if (!Array.isArray(saints)) err(`${where}: must be an array of saints`)
  else {
    const ids = new Set()
    for (const s of saints) {
      if (!s.id || !s.name) err(`${where}: entry needs id and name: ${JSON.stringify(s).slice(0, 80)}`)
      if (ids.has(s.id)) err(`${where}: duplicate id "${s.id}"`)
      ids.add(s.id)
      const [m, d] = String(s.feast ?? '').split('-').map(Number)
      const valid = /^\d\d-\d\d$/.test(s.feast ?? '') && m >= 1 && m <= 12 && d >= 1 && d <= new Date(Date.UTC(2024, m, 0)).getUTCDate()
      if (!valid) err(`${where}: "${s.id}" feast must be a real date as "MM-DD"`)
      if (s.fatherId && !fatherIds.has(s.fatherId)) err(`${where}: "${s.id}" refers to unknown Father "${s.fatherId}"`)
    }
  }
}

const listIds = new Set()
for (const rel of manifest.readingLists) {
  const l = readJson(rel)
  if (!l) continue
  const where = `data/${rel}`
  if (!l.id || !l.title) err(`${where}: needs "id" and "title"`)
  if (listIds.has(l.id)) err(`${where}: duplicate reading list id "${l.id}"`)
  listIds.add(l.id)
  if (l.level && !LEVELS.includes(l.level)) err(`${where}: level must be one of ${LEVELS.join(', ')}`)
  if (l.pace && !PACES.includes(l.pace)) err(`${where}: pace must be one of ${PACES.join(', ')}`)
  if (l.color && !COLORS.includes(l.color)) err(`${where}: color must be one of ${COLORS.join(', ')}`)
  if (l.id?.startsWith('my-')) err(`${where}: ids starting "my-" are kept for readers' own lists`)
  if (l.stages && !(Array.isArray(l.stages) && l.stages.every((s) => STAGES.includes(s))))
    err(`${where}: stages must be a list of ${STAGES.join(', ')}`)
  const seenReadings = new Set()
  let n = 0
  for (const s of l.sections ?? []) {
    if (!s.title) err(`${where}: every section needs a "title"`)
    if (s.scripture && !(Array.isArray(s.scripture) && s.scripture.every((x) => typeof x === 'string' && x.trim())))
      err(`${where}: section "${s.title}": "scripture" must be a list of references`)
    for (const r of s.readings ?? []) {
      n++
      const key = `${r.work}/${r.chapter}`
      if (seenReadings.has(key)) warn(`${where}: "${key}" appears more than once`)
      seenReadings.add(key)
      const w = works.get(r.work)
      const c = w?.chapters.find((c) => c.id === r.chapter)
      if (!w) err(`${where}: unknown work "${r.work}"`)
      else if (!c) err(`${where}: work "${r.work}" has no chapter "${r.chapter}"`)
      else if (r.startPage || r.endPage) {
        const s = r.startPage ?? c.startPage
        const e = r.endPage ?? c.endPage
        if (s > e) err(`${where}: ${r.work}/${r.chapter} page override ${s}–${e} is reversed`)
      }
    }
  }
  if (!n) warn(`${where}: has no readings`)
}

finish()

function finish() {
  warnings.forEach((w) => console.warn('⚠', w))
  errors.forEach((e) => console.error('✗', e))
  if (errors.length) {
    console.error(`\n${errors.length} error(s).`)
    process.exit(1)
  }
  console.log(
    `✓ data is valid (${works?.size ?? 0} works, ${manifest?.readingLists.length ?? 0} reading lists, ${glossaryCount} glossary terms)`,
  )
  process.exit(0)
}
