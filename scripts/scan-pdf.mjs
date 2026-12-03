#!/usr/bin/env node
// Helps you map chapters to page numbers when adding a new PDF.
// Prints, for each page, the lines that look like chapter or section headings.
//
//   npm run scan-pdf -- public/pdfs/my-book.pdf
//   npm run scan-pdf -- public/pdfs/my-book.pdf --pattern "^(Book|Homily) [IVXLC]+"
//
// Page numbers printed here are the physical PDF pages used by "startPage"/"endPage".
import { readFileSync } from 'node:fs'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

const args = process.argv.slice(2)
const pi = args.indexOf('--pattern')
const file = args.find((a, i) => !a.startsWith('--') && (pi < 0 || i !== pi + 1))
const pattern = new RegExp(
  pi >= 0 ? args[pi + 1] : String.raw`^\s*(chapter|book|homily|oration|letter|epistle|part|prologue|preface|introduction)\b|^\s*\(?\d{1,3}[.)]\s+\S`,
  'i',
)
if (!file) {
  console.error('Usage: npm run scan-pdf -- <file.pdf> [--pattern <regex>]')
  process.exit(1)
}

const task = getDocument({ data: new Uint8Array(readFileSync(file)), verbosity: 0 })
const doc = await task.promise
console.log(`${file}: ${doc.numPages} pages\n`)

let words = 0
for (let p = 1; p <= doc.numPages; p++) {
  const page = await doc.getPage(p)
  const { items } = await page.getTextContent()
  words += items.reduce((n, it) => n + ('str' in it ? it.str.split(/\s+/).filter(Boolean).length : 0), 0)
  // Group text items into lines by their y position.
  const lines = new Map()
  for (const it of items) {
    if (!('str' in it) || !it.str.trim()) continue
    const y = Math.round(it.transform[5])
    lines.set(y, (lines.get(y) ?? '') + it.str)
  }
  const hits = [...lines.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([, t]) => t.replace(/\s+/g, ' ').trim())
    .filter((t) => pattern.test(t))
  if (hits.length) {
    console.log(`p.${p}`)
    hits.forEach((h) => console.log(`    ${h.length > 100 ? h.slice(0, 100) + '…' : h}`))
  }
}
console.log(`\nAbout ${Math.round(words / doc.numPages)} words per page (use as "wordsPerPage").`)
await task.destroy()
