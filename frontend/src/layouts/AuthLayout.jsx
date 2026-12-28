// Plain single column for login, reset password and similar pages. No card, no logo graphic.
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="mx-auto w-full max-w-sm px-5 pb-16 pt-14">
      <p className="wordmark mb-10 border-b-2 border-base-content pb-2 text-lg font-bold">StockFlow</p>
      {title && <h1 className="text-2xl font-semibold">{title}</h1>}
      {subtitle && <p className="mt-2 text-sm opacity-70">{subtitle}</p>}
      <div className="mt-6 space-y-4">{children}</div>
      {footer && <div className="mt-8 border-t border-base-300 pt-4 text-sm">{footer}</div>}
    </div>
  )
}
