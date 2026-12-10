import 'dotenv/config'

const required = ['DATABASE_URL', 'FRONTEND_URL']
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`)
  }
}

const nodeEnv = process.env.NODE_ENV ?? 'development'
const sameSite = (process.env.COOKIE_SAMESITE ?? 'lax').toLowerCase() // lax | strict | none

export const env = {
  nodeEnv,
  isProd: nodeEnv === 'production',
  port: Number(process.env.PORT ?? 5000),
  frontendUrl: process.env.FRONTEND_URL.replace(/\/$/, ''),

  cookieName: 'stockflow_session',
  cookieDomain: process.env.COOKIE_DOMAIN || undefined,
  cookieSameSite: sameSite,
  // SameSite=None only works over HTTPS, so force Secure in that case.
  cookieSecure: nodeEnv === 'production' || sameSite === 'none',

  sessionIdleHours: Number(process.env.SESSION_IDLE_HOURS ?? 12),
  sessionMaxDays: Number(process.env.SESSION_MAX_DAYS ?? 7),

  maxFailedLogins: Number(process.env.MAX_FAILED_LOGINS ?? 5),
  lockoutMinutes: Number(process.env.LOCKOUT_MINUTES ?? 15),
}
