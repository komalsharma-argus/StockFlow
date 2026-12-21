import { Link } from 'react-router-dom'

export default function Forbidden() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
      <p className="text-5xl font-bold text-warning">403</p>
      <p className="text-lg">You do not have permission to open this page.</p>
      <p className="text-sm opacity-70">If you think this is a mistake, ask your Admin to check your role.</p>
      <Link to="/" className="btn btn-primary">
        Back to the dashboard
      </Link>
    </div>
  )
}
