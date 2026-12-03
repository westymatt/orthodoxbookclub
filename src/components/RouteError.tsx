import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { OrthodoxCross } from './OrthodoxCross'

/** Shown instead of React Router's developer screen when a page throws. */
export function RouteError() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Unknown error'

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center px-6 text-center">
      <OrthodoxCross className="h-14 text-gold" />
      <h1 className="mt-6 font-display text-4xl font-semibold">Something went wrong</h1>
      <p className="mt-3 text-muted">This page could not be shown. Please try again.</p>
      <pre className="mt-6 max-w-full overflow-x-auto rounded-xl bg-surface-2 px-4 py-3 text-left text-xs text-muted">
        {message}
      </pre>
      <div className="mt-8 flex gap-2">
        <button className="btn-ghost" onClick={() => location.reload()}>
          Reload
        </button>
        <Link to="/" className="btn-primary" reloadDocument>
          Return home
        </Link>
      </div>
    </div>
  )
}
