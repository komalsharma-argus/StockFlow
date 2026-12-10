// Parses req.body with a Zod schema. Bad input throws a ZodError, which the
// error handler returns as a 400. Handlers then receive clean, typed data.
export const validate = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body)
    next()
  } catch (err) {
    next(err)
  }
}
