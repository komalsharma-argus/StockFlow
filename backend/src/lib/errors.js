// Errors we throw on purpose. The error handler turns them into JSON responses.
export class AppError extends Error {
  constructor(status, message, code = 'ERROR') {
    super(message)
    this.status = status
    this.code = code
  }
}
