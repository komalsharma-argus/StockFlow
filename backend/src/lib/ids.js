import { AppError } from './errors.js'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Returns the id in lowercase, or stops the request with a 400.
export function parseUuid(value, label = 'id') {
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) {
    throw new AppError(400, `Invalid ${label}`, 'VALIDATION_ERROR')
  }
  return value.toLowerCase()
}
