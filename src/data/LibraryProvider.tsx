import { useEffect, useState, type ReactNode } from 'react'
import { OrthodoxCross } from '../components/OrthodoxCross'
import { LibraryContext } from './context'
import { loadLibrary } from './load'
import type { Library } from './model'

type State = { status: 'loading' } | { status: 'ready'; lib: Library } | { status: 'error'; error: Error }

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    loadLibrary().then(
      (lib) => !cancelled && setState({ status: 'ready', lib }),
      (error: Error) => !cancelled && setState({ status: 'error', error }),
    )
    return () => {
      cancelled = true
    }
  }, [])

  if (state.status === 'ready') return <LibraryContext value={state.lib}>{children}</LibraryContext>

  return (
    <div className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="flex flex-col items-center">
        <OrthodoxCross className={`h-14 text-gold ${state.status === 'loading' ? 'animate-pulse' : ''}`} />
        {state.status === 'loading' ? (
          <p className="mt-5 font-display text-2xl text-muted">Opening the library…</p>
        ) : (
          <>
            <h1 className="mt-5 font-display text-3xl font-semibold text-wine">The library could not be loaded</h1>
            <p className="mt-3 max-w-md text-muted">{state.error.message}</p>
            <button className="btn-ghost mt-6" onClick={() => location.reload()}>
              Try again
            </button>
          </>
        )}
      </div>
    </div>
  )
}
