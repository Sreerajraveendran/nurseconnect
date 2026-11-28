/**
 * An error carrying an HTTP status. Anything thrown that is *not* an ApiError
 * is treated by the error middleware as an unexpected fault: it gets logged
 * with its stack and reported to the client as a generic 500, so internal
 * details never leak.
 */
export default class ApiError extends Error {
  constructor(statusCode, message, { details, cause } = {}) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.expected = true;
    if (details) this.details = details;
    if (cause) this.cause = cause;
    Error.captureStackTrace?.(this, ApiError);
  }

  static badRequest(message = "Bad request", details) {
    return new ApiError(400, message, { details });
  }

  static unauthorized(message = "Authentication required") {
    return new ApiError(401, message);
  }

  static forbidden(message = "You do not have permission to do that") {
    return new ApiError(403, message);
  }

  static notFound(message = "Resource not found") {
    return new ApiError(404, message);
  }

  static conflict(message = "Resource already exists") {
    return new ApiError(409, message);
  }

  static unprocessable(message = "Request could not be processed", details) {
    return new ApiError(422, message, { details });
  }

  static serviceUnavailable(message = "Service unavailable") {
    return new ApiError(503, message);
  }
}
