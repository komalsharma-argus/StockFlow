import { env } from '../config/env.js'
import { AppError } from '../lib/errors.js'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

// Extra CSRF protection on top of SameSite cookies: a browser request that
// changes data must come from our own frontend.
export function originCheck(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next()
  const origin = req.get('origin')
  if (origin && origin !== env.frontendUrl) {
    return next(new AppError(403, 'Request origin not allowed', 'BAD_ORIGIN'))
  }
  next()
}
