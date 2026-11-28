import logger from "./logger.js";
import ApiError from "./ApiError.js";

/** Terminal 404 handler: mounted after every route, so unmatched paths get JSON. */
export function notFoundHandler(req, _res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Maps known error shapes onto an HTTP status and a safe client message.
 *
 * Library errors are recognised by `name` rather than `instanceof`, so this
 * package needs no dependency on mongoose, multer or a particular zod copy -
 * each service brings its own.
 */
function normalize(error, { maxUploadMb }) {
  if (error instanceof ApiError) {
    return {
      statusCode: error.statusCode,
      message: error.message,
      details: error.details,
      expected: true,
    };
  }

  if (error?.name === "ZodError" && Array.isArray(error.issues)) {
    return {
      statusCode: 400,
      message: "Validation failed",
      details: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
      expected: true,
    };
  }

  // mongoose.Error.ValidationError
  if (error?.name === "ValidationError" && error.errors && typeof error.errors === "object") {
    return {
      statusCode: 400,
      message: "Validation failed",
      details: Object.values(error.errors).map((e) => ({
        field: e.path,
        message: e.message,
      })),
      expected: true,
    };
  }

  // mongoose.Error.CastError
  if (error?.name === "CastError") {
    return { statusCode: 400, message: `Invalid value for "${error.path}"`, expected: true };
  }

  // Duplicate key on a unique index - most often a re-used email.
  if (error?.code === 11000) {
    const field = Object.keys(error.keyPattern ?? {})[0] ?? "field";
    return {
      statusCode: 409,
      message: `That ${field} is already registered`,
      expected: true,
    };
  }

  if (error?.name === "MulterError") {
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? `File is larger than the ${maxUploadMb}MB limit`
        : `Upload rejected: ${error.message}`;
    return { statusCode: 400, message, expected: true };
  }

  // Unrecognised: assume a genuine fault and reveal nothing.
  return {
    statusCode: 500,
    message: "Something went wrong",
    expected: false,
  };
}

/**
 * Builds the single error sink. Express only routes errors to a middleware
 * declared with all four parameters - dropping `next` silently turns it back
 * into an ordinary middleware that never sees an error.
 *
 *   app.use(createErrorHandler({ isProduction, maxUploadMb }))
 */
export function createErrorHandler({ isProduction = false, maxUploadMb = 5 } = {}) {
  return function errorHandler(error, req, res, next) {
    if (res.headersSent) return next(error);

    const { statusCode, message, details, expected } = normalize(error, { maxUploadMb });

    if (expected) {
      logger.warn(`${req.method} ${req.originalUrl} -> ${statusCode} ${message}`);
    } else {
      logger.error(`${req.method} ${req.originalUrl} -> 500`, error);
    }

    const body = { success: false, message };
    if (details) body.details = details;
    // Stacks are a debugging aid locally and an information leak in production.
    if (!isProduction && !expected) body.stack = error.stack;

    return res.status(statusCode).json(body);
  };
}
