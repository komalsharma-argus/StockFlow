import crypto from 'node:crypto'
import { env } from '../../config/env.js'
import { AppError } from '../../lib/errors.js'
import { buildAuthUrl, exchangeCode, isGoogleConfigured } from '../../lib/googleOAuth.js'
import { sessionCookieOptions } from '../../lib/session.js'
import * as googleService from './google.service.js'

const OAUTH_COOKIE = 'stockflow_oauth'
const requestMeta = (req) => ({ ip: req.ip, userAgent: req.get('user-agent') })

// The short-lived cookie that remembers our side of the handshake. Google sends
// the browser back with a top-level GET, so it must be Lax (or None), never Strict.
function oauthCookieOptions() {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite === 'none' ? 'none' : 'lax',
    path: '/auth/google',
    domain: env.cookieDomain,
  }
}

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a))
  const y = Buffer.from(String(b))
  return x.length === y.length && crypto.timingSafeEqual(x, y)
}

// Failures send the browser back to the React app with a code it can translate
// into a message. We only ever redirect to our own frontend address.
const errorUrl = (intent, code) =>
  intent === 'link'
    ? `${env.frontendUrl}/account?google_error=${encodeURIComponent(code)}`
    : `${env.frontendUrl}/login?error=${encodeURIComponent(code)}`

export function requireGoogleConfigured(req, res, next) {
  if (!isGoogleConfigured()) {
    return next(new AppError(503, 'Google sign-in is not configured', 'GOOGLE_NOT_CONFIGURED'))
  }
  next()
}

export const providers = (req, res) => res.json({ google: isGoogleConfigured() })

async function begin(res, intent, userId) {
  const state = crypto.randomBytes(24).toString('base64url')
  const { url, codeVerifier } = await buildAuthUrl(state)

  res.cookie(OAUTH_COOKIE, JSON.stringify({ state, verifier: codeVerifier, intent, userId }), {
    ...oauthCookieOptions(),
    signed: true,
    maxAge: 10 * 60 * 1000,
  })
  res.redirect(url)
}

// GET /auth/google  -> start "Continue with Google"
export async function start(req, res, next) {
  try {
    await begin(res, 'login', null)
  } catch (err) {
    next(err)
  }
}

// GET /auth/google/link  -> start "Connect Google" (user must be logged in)
export async function startLink(req, res, next) {
  try {
    await begin(res, 'link', req.user.id)
  } catch (err) {
    next(err)
  }
}

// GET /auth/google/callback  -> Google sends the browser back here
export async function callback(req, res) {
  const raw = req.signedCookies?.[OAUTH_COOKIE]
  res.clearCookie(OAUTH_COOKIE, oauthCookieOptions())

  let saved = null
  try {
    saved = raw ? JSON.parse(raw) : null
  } catch {
    saved = null
  }
  const intent = saved?.intent === 'link' ? 'link' : 'login'
  const redirectError = (code) => res.redirect(errorUrl(intent, code))

  try {
    if (req.query.error) return redirectError('google_cancelled')

    const { code, state } = req.query
    if (!saved || typeof code !== 'string' || typeof state !== 'string' || !safeEqual(state, saved.state)) {
      return redirectError('google_failed')
    }

    const profile = await exchangeCode(code, saved.verifier)
    const meta = requestMeta(req)

    if (intent === 'link') {
      const result = await googleService.linkToUser(
        { profile, expectedUserId: saved.userId, sessionToken: req.cookies?.[env.cookieName] },
        meta,
      )
      return result.ok
        ? res.redirect(`${env.frontendUrl}/account?google=linked`)
        : redirectError(result.error)
    }

    const result = await googleService.loginWithGoogle(profile, meta)
    if (!result.ok) return redirectError(result.error)

    res.cookie(env.cookieName, result.token, sessionCookieOptions(result.session.absoluteExpiresAt))
    return res.redirect(`${env.frontendUrl}/`)
  } catch (err) {
    console.error('Google sign-in failed:', err.message)
    return redirectError('google_failed')
  }
}

// DELETE /auth/google  -> "Disconnect Google"
export async function unlink(req, res, next) {
  try {
    await googleService.unlinkGoogle(req.user.id, requestMeta(req))
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
