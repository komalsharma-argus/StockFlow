import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import Alert from '../components/Alert.jsx'
import { DASHBOARDS } from '../config/dashboards.js'

function Tile({ tile }) {
  const Icon = tile.icon
  const body = (
    <div className={`card h-full bg-base-100 shadow-sm ${tile.status === 'live' ? 'transition hover:shadow-md' : ''}`}>
      <div className="card-body gap-2 p-5">
        <div className="flex items-start justify-between">
          <span className="rounded-lg bg-primary/10 p-2 text-primary">
            <Icon size={22} />
          </span>
          {tile.status === 'soon' && <span className="badge badge-ghost badge-sm">Coming soon</span>}
        </div>
        <h3 className="font-semibold">{tile.title}</h3>
        <p className="text-sm opacity-70">{tile.description}</p>
      </div>
    </div>
  )

  return tile.status === 'live' && tile.to ? (
    <Link to={tile.to} className="block h-full">
      {body}
    </Link>
  ) : (
    <div className="h-full opacity-80">{body}</div>
  )
}

// Each role gets its own dashboard (see config/dashboards.js). The modules shown are
// real pages once built; until then they are labelled "Coming soon".
export default function Dashboard() {
  const { user, canAny } = useAuth()
  const config = DASHBOARDS[user.role]

  if (!config) {
    return <Alert type="warning">No dashboard is set up for your role yet.</Alert>
  }

  const tiles = config.tiles.filter((tile) => canAny(tile.permission))
  const needsEmail = !user.emailVerified && user.role !== 'CUSTOMER'
  const customerNeedsEmail = !user.emailVerified && user.role === 'CUSTOMER'

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{config.title}</h1>
        <p className="opacity-70">
          Welcome, {user.name}. {config.tagline}
        </p>
      </div>

      {needsEmail && (
        <Alert type="warning">
          You have no verified email on your account, so you cannot reset your password yourself.{' '}
          <Link to="/account" className="link font-medium">
            Add and confirm your email
          </Link>
          .
        </Alert>
      )}
      {customerNeedsEmail && (
        <Alert type="info">
          Add an email address to be able to reset your own password.{' '}
          <Link to="/account" className="link font-medium">
            Open my account
          </Link>
          .
        </Alert>
      )}
      {config.readOnly && (
        <Alert type="info">Your access is read-only. You can view and export data, but not change anything.</Alert>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide opacity-60">Your modules</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {tiles.map((tile) => (
            <Tile key={tile.title} tile={tile} />
          ))}
        </div>
      </section>
    </div>
  )
}
