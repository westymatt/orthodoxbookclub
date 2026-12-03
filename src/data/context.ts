import { createContext, use } from 'react'
import type { Library } from './model'

export const LibraryContext = createContext<Library | null>(null)

export function useLibrary(): Library {
  const lib = use(LibraryContext)
  if (!lib) throw new Error('useLibrary must be used inside <LibraryProvider>')
  return lib
}
