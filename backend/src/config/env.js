import 'dotenv/config'

const required = ['DATABASE_URL', 'FRONTEND_URL', 'COOKIE_SECRET']
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`)
  }
}

const nodeEnv = process.env.NODE_ENV ?? 'development'
const sameSite = (process.env.COOKIE_SAMESITE ?? 'lax').toLowerCase() // lax | strict | none
const smtpPort = Number(process.env.SMTP_PORT ?? 465)
const smtpUser = process.env.SMTP_USER ?? ''

export const env = {
  nodeEnv,
  isProd: nodeEnv === 'production',
  port: Number(process.env.PORT ?? 5000),
  frontendUrl: process.env.FRONTEND_URL.replace(/\/$/, ''),
  appName: process.env.APP_NAME ?? 'StockFlow',
  timezone: process.env.APP_TIMEZONE ?? 'Asia/Kolkata',

  cookieName: 'stockflow_session',
  // Signs the short-lived cookie used during Google sign-in.
  cookieSecret: process.env.COOKIE_SECRET,
  cookieDomain: process.env.COOKIE_DOMAIN || undefined,
  cookieSameSite: sameSite,
  // SameSite=None only works over HTTPS, so force Secure in that case.
  cookieSecure: nodeEnv === 'production' || sameSite === 'none',

  sessionIdleHours: Number(process.env.SESSION_IDLE_HOURS ?? 12),
  sessionMaxDays: Number(process.env.SESSION_MAX_DAYS ?? 7),

  maxFailedLogins: Number(process.env.MAX_FAILED_LOGINS ?? 5),
  lockoutMinutes: Number(process.env.LOCKOUT_MINUTES ?? 15),

  // One-time emailed links
  resetTokenMinutes: Number(process.env.RESET_TOKEN_MINUTES ?? 60),
  inviteTokenHours: Number(process.env.INVITE_TOKEN_HOURS ?? 48),
  verifyTokenHours: Number(process.env.VERIFY_TOKEN_HOURS ?? 24),
  maxResetEmailsPerHour: Number(process.env.MAX_RESET_EMAILS_PER_HOUR ?? 3),

  // Google sign-in. Leave these empty to turn Google sign-in off.
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID ?? '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
    redirectUri: process.env.GOOGLE_REDIRECT_URI ?? '',
  },

  // Outgoing email (Gmail SMTP by default; any SMTP provider works)
  smtp: {
    host: process.env.SMTP_HOST ?? 'smtp.gmail.com',
    port: smtpPort,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : smtpPort === 465,
    user: smtpUser,
    // Google shows app passwords in groups with spaces; spaces are not part of it.
    pass: (process.env.SMTP_PASS ?? '').replace(/\s+/g, ''),
    from: process.env.MAIL_FROM ?? (smtpUser ? `"${process.env.APP_NAME ?? 'StockFlow'}" <${smtpUser}>` : ''),
  },
}
