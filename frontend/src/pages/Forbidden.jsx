import { Link } from 'react-router-dom'

export default function Forbidden() {
  return (
    <div className="max-w-md">
      <h1 className="text-2xl font-semibold">No access</h1>
      <p className="mt-2 text-sm opacity-70">Your role does not allow you to open this page. If that seems wrong, ask an Admin.</p>
      <p className="mt-4 text-sm">
        <Link to="/" className="link">
          Go back
        </Link>
      </p>
    </div>
  )
}
