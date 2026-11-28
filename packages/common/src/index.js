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

// Platform: shared by every service process.
export { optional, baseEnvSchema, loadEnv } from "./env.js";
export { getRedis, setRedis, connectRedis, disconnectRedis } from "./redis.js";
export { createRateLimiters } from "./rateLimit.js";
export { createStorage, createS3Client, diskDriver, s3Driver, generateKey } from "./storage.js";
export { UPLOAD_URL_PREFIX, publicPath, createUploaders } from "./upload.js";
export {
  extractBearerToken,
  verifyAccessToken,
  createAuthenticate,
  principalFromClaims,
  isAccountBlocked,
  setAccountBlocked,
  replaceBlockedAccounts,
} from "./auth.js";
export { INTERNAL_TOKEN_HEADER, requireInternalToken, createInternalClient } from "./internal.js";
export { createServiceApp, connectMongo, disconnectMongo, runService } from "./service.js";
export { attachRefs } from "./lookups.js";
export { copyCollections } from "./migrate.js";
export {
  EXCHANGE,
  topicMatches,
  connectEvents,
  resetEvents,
  publishEvent,
  subscribeEvents,
  closeEvents,
} from "./events.js";
