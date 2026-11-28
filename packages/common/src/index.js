/**
 * @nurseconnect/common - code every NurseConnect service shares.
 *
 * Only framework-level pieces live here (errors, validation, authorization,
 * logging). Domain code never does: a service that needs another service's
 * data asks for it over HTTP or an event, never through this package.
 */
export { default as ApiError } from "./ApiError.js";
export { default as asyncHandler } from "./asyncHandler.js";
export { default as pick } from "./pick.js";
export { default as sanitizeRichText } from "./sanitizeHtml.js";
export { default as logger } from "./logger.js";
export { ROLES, authorize, authorizeSelfOrAdmin } from "./authorize.js";
export { default as validate, objectId } from "./validate.js";
export { createErrorHandler, notFoundHandler } from "./errors.js";
