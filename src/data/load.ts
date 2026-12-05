import { asset } from '../lib/format'
import type { Father, GlossaryEntry, LibraryManifest, ReadingList, Saint, Work } from '../types'
import { buildLibrary, type Library } from './model'

export async function getJson<T>(path: string): Promise<T> {
  // no-cache: revalidate, so edits to the JSON on the server show up without a rebuild.
  const res = await fetch(asset(`data/${path}`), { cache: 'no-cache' })
  if (!res.ok) throw new Error(`Could not load data/${path} (HTTP ${res.status}).`)
  try {
    return (await res.json()) as T
  } catch (e) {
    throw new Error(`data/${path} is not valid JSON: ${(e as Error).message}`)
  }
}

/** Fetch library.json and every file it lists. */
export async function loadLibrary(): Promise<Library> {
  const manifest = await getJson<LibraryManifest>('library.json')
  const [fathers, glossary, saints, works, readingLists] = await Promise.all([
    getJson<Father[]>(manifest.fathers),
    manifest.glossary ? getJson<GlossaryEntry[]>(manifest.glossary) : Promise.resolve([]),
    manifest.saints ? getJson<Saint[]>(manifest.saints) : Promise.resolve([]),
    Promise.all(manifest.works.map((p) => getJson<Work>(p))),
    Promise.all(manifest.readingLists.map((p) => getJson<ReadingList>(p))),
  ])
  return buildLibrary({ site: manifest.site, prayer: manifest.prayer, glossary, saints, fathers, works, readingLists })
}
