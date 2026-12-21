import { Boxes } from 'lucide-react'

// Centered card used by login, forgot password, reset password and similar pages.
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-base-200 p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2 text-2xl font-bold">
          <Boxes className="text-primary" size={30} />
          StockFlow
        </div>
        <div className="card bg-base-100 shadow-md">
          <div className="card-body gap-4">
            {title && (
              <div>
                <h1 className="text-xl font-semibold">{title}</h1>
                {subtitle && <p className="mt-1 text-sm opacity-70">{subtitle}</p>}
              </div>
            )}
            {children}
          </div>
        </div>
        {footer && <div className="mt-4 text-center text-sm">{footer}</div>}
      </div>
    </div>
  )
}
