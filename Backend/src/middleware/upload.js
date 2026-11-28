import multer from "multer";
import { ApiError } from "@nurseconnect/common";
import env from "../config/env.js";
import storage from "../config/storage.js";

/**
 * The public URL prefix. Fixed, not derived from UPLOAD_DIR: the frontend
 * hardcodes `/uploads/`, so moving the files must not move the URLs.
 */
export const UPLOAD_URL_PREFIX = "/uploads";

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const DOCUMENT_TYPES = new Set(["application/pdf"]);

function filterFor(allowedTypes) {
  return (_req, file, cb) => {
    if (allowedTypes.has(file.mimetype)) return cb(null, true);
    return cb(
      ApiError.badRequest(
        `Unsupported file type "${file.mimetype}". Allowed: ${[...allowedTypes].join(", ")}`,
      ),
    );
  };
}

/**
 * Builds a multer instance constrained to a media class and the configured
 * size ceiling. Without a `limits` block multer will buffer a file of any size.
 */
function createUploader(allowedTypes) {
  return multer({
    // Disk or S3, per STORAGE_DRIVER. Either way `req.file.filename` is the
    // generated storage key, which is what controllers persist.
    storage: storage.multerEngine,
    limits: { fileSize: env.maxUploadBytes, files: 10 },
    fileFilter: filterFor(allowedTypes),
  });
}

export const uploadImage = createUploader(IMAGE_TYPES);
export const uploadDocument = createUploader(
  new Set([...IMAGE_TYPES, ...DOCUMENT_TYPES]),
);

/** Public URL path for a stored file, as served by the static handler. */
export function publicPath(filename) {
  return `${UPLOAD_URL_PREFIX}/${filename}`;
}

