# Orthodox Book Club

**[orthodoxbookclub.org](https://orthodoxbookclub.org)**: reading the Holy Fathers together.

A static React site for catechumens, parish study groups and households: a library of writings by
the Holy Fathers (as PDFs) plus reading lists of chosen chapters. All content is driven by JSON files. There is no backend and no
database. Everything about a visitor (profile, progress, reading time, notes, saved books, their own
lists, preferences, remembered filters) is saved in their browser's localStorage and never sent anywhere.

## Features

- **Reading lists** grouped by week (or by day), each with a level, Scripture readings to go
  alongside, and a note and discussion questions for each reading. They show reading-time estimates,
  progress and an "up next" marker. Seven lists are included: essentials, preparing for Baptism, seven
  days with St. Anthony, On the Incarnation chapter by chapter, the spiritual struggle, the Holy Trinity,
  and the Church and her Tradition.
- **Reading plans:** start a list on a date and the site shows which week (or day) you are in,
  whether you are on track, and today's reading on the home page.
- **Read together:** a guide to starting a book club (`/#/together`), with an order for meetings and
  tips for leaders. An invitation is just a list link with a start date
  (`/#/lists/essentials?start=2026-12-06`); whoever opens it can join the same plan. There are no
  accounts: each member's progress stays in their own browser.
- **A reader** with two views:
  - **Pages:** the chosen pages of the PDF, each rendered as it scrolls into view, with zoom. It says
    where to begin and stop when a chapter starts or ends partway down a page.
  - **Text:** the same chapter as reflowed text (extracted from the PDF), trimmed to exactly the
    chapter, with adjustable text size and page markers in the margin.

  On a phone the reader opens in the Text view, tucks the site header away while you scroll, and
  puts its controls in a bar at the bottom of the screen (previous/next reading, page, view,
  settings). The settings sheet sets text size, line spacing and a page (black on white, like the PDF), sepia or night surface for the
  Text view, and zoom, trimmed margins and night pages for the Pages view. The screen is kept awake
  while reading, and glossary terms are underlined where they first appear.

  Both views have search highlighting, a scroll-progress bar and the current page. The reader
  remembers where you stopped ("continue from page 18"), and has a focus mode (`F`) that hides the
  site's header and footer. It has ←/→ keys for the previous/next reading, the prayer before
  reading, and a private notes box for each reading.
- **Full-text search** across every work (`/` from anywhere), with phrase search in quotes. Each
  result opens the reader at the matching passage, highlighted.
- **A glossary** of terms readers meet (Theotokos, Logos, Holy Tradition…). Terms in reading notes
  are underlined and open a short definition.
- **My reading** (`/#/me`): a dashboard with this week's minutes against a goal, a day streak,
  readings finished, a 16-week reading calendar (with a table view), plan readings due today, your own
  lists, lists in progress, suggestions for your stage, your shelf of saved books, recently finished
  readings and all your notes (export to Markdown). Reading time is counted only while a reading is
  open and in use.
- **Profile** (`/#/me/profile`): a profile card in a liturgical colour of your choice, then name,
  patron saint, stage (inquirer, catechumen, Orthodox), parish, catechist and a weekly goal. They
  personalise the dashboard, suggest lists, and are printed on handouts and exported notes. Choosing a
  patron from the saints list gives your name day, shown on the dashboard as it approaches. Backup,
  restore (with a reminder when a backup is over a month old) and "erase all my data" live here too.
- **Your own reading lists:** make a list from any chapters (*Add to list* in the library and the
  reader), reorder it, and set readings per week or day. Your lists work like the curated ones:
  progress, plans and printing.
- **Saved books:** bookmark any work; see your shelf in the library and on the dashboard.
- **Contact** (`/#/contact`): the site's email address (`site.email` in `library.json`).
- **A printable handout** of any reading list, including the questions, for catechism class.
- **A library** grouped by Church Father, with search, topic filters and a contents page for each work.
- Light and dark themes, a mobile layout, a skip link and keyboard access.

**Stack:** Vite · React 19 · TypeScript · Tailwind CSS v4 · React Router (hash routing) · react-pdf (PDF.js)

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # validates the JSON, type-checks, and writes the static site to dist/
npm run preview    # serve dist/ locally
npm run check      # validate data + type-check + lint + unit tests
```

`dev` and `build` first run `npm run extract-text`. It reads each PDF and writes
`public/data/text/<work>.json`, which the text view and search use. This is fast when nothing
has changed: a work is only re-extracted when its PDF is newer than its text file. To redo all
of them, run `npm run extract-text -- --force`. The text files are generated, so they are
git-ignored.

## Deploying

`npm run build`, then upload the `dist/` folder to any static host (GitHub Pages, Netlify,
Cloudflare Pages, S3, an nginx folder…). The build uses relative paths and hash URLs
(`/#/lists/essentials`), so it works from any sub-path with no rewrite rules.

The live site is deployed by `.github/workflows/deploy.yml`: every push to `main` runs the tests,
builds, and publishes to GitHub Pages at the custom domain `orthodoxbookclub.org` (set in the repo's
Settings → Pages). The social-preview image (`public/og-image.png`) and the meta tags in `index.html`
use that address.

### Password

The deployed site asks for a shared password before showing anything. It is a simple gate that
keeps casual visitors out. It is not real security: the files under `data/` and `pdfs/` can still
be fetched by anyone who knows their URLs, and robots.txt and a `noindex` meta tag keep search
engines away.

The build embeds only the password's SHA-256 hash, read from the `SITE_PASSWORD_HASH` Actions secret:

```sh
printf '%s' 'the-password' | sha256sum | cut -d' ' -f1 | gh secret set SITE_PASSWORD_HASH
```

Then push (or re-run the workflow) to redeploy. Changing the password locks out everyone who
unlocked with the old one. With no hash set, as in local `npm run dev`, the gate is off. To try it
locally, run `VITE_SITE_PASSWORD_HASH=<hash> npm run build && npm run preview`.

## Project layout

```
public/
  pdfs/                     the source PDFs (served as-is)
  data/
    library.json            manifest: site text, prayer + which files to load
    fathers.json            authors
    glossary.json           terms and short definitions
    saints.json             patron saints for the profile, with fixed feast days
    works/*.json            one file per PDF: its chapters → page ranges
    reading-lists/*.json    catechetical reading lists
    text/*.json             GENERATED by extract-text: the PDFs' text, by page and paragraph
scripts/
  validate.mjs              checks every JSON reference against the PDFs (runs before build)
  extract-text.mjs          extracts paragraphs and section numbers from the PDFs
  scan-pdf.mjs              finds chapter headings and their page numbers in a PDF
  lib/text.mjs              the extraction heuristics (unit-tested)
src/
  data/                     model.ts (pure, unit-tested), load.ts + text.ts (fetch), context + provider
  lib/                      pure logic (search, chapterText, plan, glossary, sections: all unit-tested),
                            and localStorage stores (store.ts) for progress, notes, preferences,
                            profile, shelf (saved books and custom lists) and remembered UI choices
  components/               layout, cards, the Orthodox cross and emblem, glossary text, shared UI
  pages/                    one file per route; reader/ holds the reader (pages and text views)
```

Because the data lives in `public/`, it is copied into `dist/data/` untouched. You can edit the
JSON on a deployed site without rebuilding.

## Data format

### `data/library.json`

```json
{
  "site": { "title": "Orthodox Book Club", "tagline": "…", "description": "…", "url": "https://orthodoxbookclub.org", "email": "admin@orthodoxbookclub.org" },
  "prayer": { "title": "Prayer before reading", "text": "Illumine our hearts, O Master…" },
  "fathers": "fathers.json",
  "glossary": "glossary.json",
  "saints": "saints.json",
  "works": ["works/on-the-incarnation.json"],
  "readingLists": ["reading-lists/essentials.json"]
}
```

The order of `works` and `readingLists` is the order they appear on the site. `prayer` and
`glossary` are optional.

### `data/fathers.json`

```json
[{ "id": "athanasius", "name": "St. Athanasius the Great", "shortName": "St. Athanasius",
   "office": "Archbishop of Alexandria", "lived": "c. 296–373",
   "feastDays": ["January 18", "May 2"], "bio": "…" }]
```

### `data/works/<id>.json`: one per PDF

```json
{
  "id": "on-the-incarnation",
  "title": "On the Incarnation",
  "originalTitle": "De Incarnatione Verbi Dei",
  "author": "athanasius",
  "translator": "A Religious of C.S.M.V.",
  "edition": "…",
  "date": "c. 318",
  "pdf": "pdfs/incarnation_athanasius.pdf",
  "pageCount": 44,
  "wordsPerPage": 570,
  "color": "gold",
  "tags": ["Christology"],
  "summary": "…",
  "chapters": [
    { "id": "4", "label": "Chapter IV", "title": "The Death of Christ",
      "sections": "§§19–25", "startPage": 16, "endPage": 20 }
  ]
}
```

- `startPage` / `endPage` are **physical PDF page numbers** (1 = first page of the file), not
  the numbers printed on the page.
- A chapter may start or end partway down a page. Give that page to both chapters. The reader
  then tells the reader where to begin and stop (e.g. "begins partway down the first page, at §16"),
  using the first number in `sections`.
- `id` only has to be unique within the work. Reading lists refer to it.
- `pageMargin` (optional, 0 to 0.3, default 0.08) is the blank margin on each side of the PDF's pages as a fraction of
  the page width. The reader crops it on phones ("Fit to the text") so the print is larger.
- `wordsPerPage` (optional) drives the reading-time estimates. `npm run scan-pdf` prints it for you.
- `color` (optional) is the cover's liturgical colour: `wine` (default), `gold`, `green`, `blue` or `purple`.

### `data/reading-lists/<id>.json`

```json
{
  "id": "essentials",
  "title": "Essential Readings for Catechumens",
  "subtitle": "…",
  "description": "…",
  "audience": "Catechumens",
  "featured": true,
  "level": "Introductory",
  "pace": "weekly",
  "color": "wine",
  "tags": ["Foundations"],
  "sections": [
    {
      "title": "Week 1 · Creation and the Fall",
      "description": "optional",
      "scripture": ["Genesis 1:1–2:3", "John 1:1–18"],
      "readings": [
        { "work": "on-the-incarnation", "chapter": "1",
          "note": "optional guidance shown above the text",
          "questions": ["optional discussion questions"] },
        { "work": "life-of-anthony", "chapter": "21-34",
          "startPage": 17, "endPage": 19, "title": "optional: assign only part of a chapter" }
      ]
    }
  ]
}
```

- `featured: true` lists appear on the home page.
- `level` is `Introductory`, `Intermediate` or `Advanced`. Lists can be filtered by level.
- `pace` is `weekly` (default) or `daily`: one section per week or per day when following a plan.
- `stages` lists who the list is suggested to on the dashboard: any of `inquirer`, `catechumen`,
  `orthodox`. Ids beginning `my-` are reserved for readers' own lists.
- `color` is the liturgical colour of the list's card and header: one of the cover colours above.
- `scripture` (per section) lists passages to read alongside the Fathers.

### `data/saints.json`

Optional. The patron saints offered in the profile (readers may still type any saint). Feasts are
fixed dates on the New (Revised Julian) Calendar as `MM-DD`; a February 29 feast is kept on the 28th
in common years. `fatherId` links a saint to an author in `fathers.json`, so the dashboard can point
to their writings on the name day.

```json
{ "id": "basil", "name": "St. Basil the Great", "feast": "01-01", "fatherId": "basil" }
```

### `data/glossary.json`

```json
[{ "id": "theotokos", "term": "Theotokos", "aliases": ["Mother of God"],
   "definition": "…", "related": ["incarnation"] }]
```

Terms and aliases are underlined in reading notes, once per note. Forms that start with a capital
match only when capitalised ("Word" but not "word"), and lowercase forms match any case.
`related` ids link entries together on the glossary page.

## Adding a new text

1. Copy the PDF into `public/pdfs/`.
2. Find the chapter pages:
   ```bash
   npm run scan-pdf -- public/pdfs/new-book.pdf
   npm run scan-pdf -- public/pdfs/new-book.pdf --pattern "^Homily [IVXLC]+"
   ```
3. Create `public/data/works/<id>.json` and add it to `library.json` → `works`. Use the
   words-per-page figure the scan prints as `wordsPerPage`.
4. Add an entry to `fathers.json` if the author is new.
5. `npm run validate` checks ids, chapter references and page ranges against the real PDFs.
6. `npm run extract-text` (or just `npm run dev`) makes the text view and search available for it.
   Section numbers such as `(12)` or `12.` are recognised. They let the text view trim a chapter
   that shares a page with its neighbour, so give chapters a `sections` range where you can.

## Notes on the included texts

| Work | PDF pages | Edition |
|---|---|---|
| St. Athanasius, *On the Incarnation* | 44 | Internet Medieval Sourcebook e-text (1998) |
| St. Athanasius, *Life of St. Anthony* | 59 | Roman Roads Media e-text (2015) |
| St. Basil, *On the Holy Spirit* (ch. I–VII, XXVII–XXX only) | 35 | Roman Roads Media e-text (2015) |

The two Roman Roads Media PDFs carry a 2015 copyright notice for that edition. Check their terms
before you host them publicly.
