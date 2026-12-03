import { Link } from 'react-router'
import { OrthodoxCross } from '../components/OrthodoxCross'
import { PageTitle } from '../components/ui'

export function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-6 py-28 text-center">
      <PageTitle>Not found</PageTitle>
      <OrthodoxCross className="h-14 text-gold" />
      <h1 className="mt-6 font-display text-4xl font-semibold">Page not found</h1>
      <p className="mt-3 text-muted">The reading or page you were looking for is not in the library.</p>
      <Link to="/" className="btn-primary mt-8">
        Return home
      </Link>
    </div>
  )
}
