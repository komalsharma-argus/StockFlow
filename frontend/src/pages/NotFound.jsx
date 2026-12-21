import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-base-200 p-4 text-center">
      <p className="text-5xl font-bold text-primary">404</p>
      <p className="text-lg">This page does not exist.</p>
      <Link to="/" className="btn btn-primary">
        Go to the dashboard
      </Link>
    </div>
  )
}
