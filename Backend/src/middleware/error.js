import { createErrorHandler, notFoundHandler } from "@nurseconnect/common";
import env from "../config/env.js";

/** The shared error sink, bound to this service's configuration. */
export const errorHandler = createErrorHandler({
  isProduction: env.isProduction,
  maxUploadMb: env.MAX_UPLOAD_MB,
});

export { notFoundHandler };
