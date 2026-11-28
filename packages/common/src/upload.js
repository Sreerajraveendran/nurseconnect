import multer from "multer";
import ApiError from "./ApiError.js";

/**
 * The public URL prefix for uploaded files. Fixed - the frontend hardcodes
 * `/uploads/` - and shared by every service, since all of them write to the
 * same storage and the gateway serves the prefix from one place.
 */
export const UPLOAD_URL_PREFIX = "/uploads";

/** Public URL path for a stored file key: "/uploads/<key>". */
export function publicPath(key) {
  return `${UPLOAD_URL_PREFIX}/${key}`;
}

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
 * Multer instances constrained to a media class and a size ceiling, writing
 * through the given storage driver. `req.file.filename` is the generated
 * storage key, which is what controllers persist.
 */
export function createUploaders({ storage, maxUploadBytes }) {
  const create = (allowedTypes) =>
    multer({
      storage: storage.multerEngine,
      // Without `limits` multer will buffer a file of any size.
      limits: { fileSize: maxUploadBytes, files: 10 },
      fileFilter: filterFor(allowedTypes),
    });

  return {
    uploadImage: create(IMAGE_TYPES),
    uploadDocument: create(new Set([...IMAGE_TYPES, ...DOCUMENT_TYPES])),
  };
}
