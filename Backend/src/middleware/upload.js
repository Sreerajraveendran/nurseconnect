import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import multer from "multer";
import env from "../config/env.js";
import ApiError from "../utils/ApiError.js";

const UPLOAD_ROOT = path.resolve(process.cwd(), env.UPLOAD_DIR);

fs.mkdirSync(UPLOAD_ROOT, { recursive: true });

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const DOCUMENT_TYPES = new Set(["application/pdf"]);

const EXTENSION_BY_MIME = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "application/pdf": ".pdf",
};

/**
 * Filenames are generated, never derived from `file.originalname`. Client-supplied
 * names are the path-traversal vector here, and these files are served back out
 * over static hosting.
 */
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_ROOT),
  filename: (_req, file, cb) => {
    const ext =
      EXTENSION_BY_MIME[file.mimetype] ??
      path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, "");
    cb(null, `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`);
  },
});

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
    storage,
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
  return `/${env.UPLOAD_DIR}/${filename}`;
}

export { UPLOAD_ROOT };
