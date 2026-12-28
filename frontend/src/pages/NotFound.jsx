import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-sm px-5 py-24">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-sm opacity-70">There is nothing at this address.</p>
      <p className="mt-4 text-sm">
        <Link to="/" className="link">
          Go to the dashboard
        </Link>
      </p>
    </div>
  )
}
