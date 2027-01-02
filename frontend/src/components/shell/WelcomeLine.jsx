import { useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext.jsx'
import { NAV_ITEMS } from '../../config/navigation.js'
import { firstName, todayLine } from '../../utils/dates.js'

// "Welcome, Meera | Today, 19 Dec, Saturday", with the page name at the right
// on every page except the dashboard.
export default function WelcomeLine() {
  const { user } = useAuth()
  const { pathname } = useLocation()

  const page = NAV_ITEMS.find((item) => item.to !== '/' && pathname.startsWith(item.to))

  return (
    <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-base-300 pb-2">
      <p className="text-sm">
        <span className="font-bold">Welcome, {firstName(user.name)}</span>
        <span className="mx-2 text-base-300">|</span>
        <span className="text-muted">{todayLine()}</span>
      </p>
      {page && <p className="text-xs font-bold uppercase tracking-wider text-muted">{page.label}</p>}
    </div>
  )
}
