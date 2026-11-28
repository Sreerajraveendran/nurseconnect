import { createUploaders, publicPath, UPLOAD_URL_PREFIX } from "@nurseconnect/common";
import env from "../config/env.js";
import storage from "../config/storage.js";

/** Multer uploaders writing through this service's storage driver. */
export const { uploadImage, uploadDocument } = createUploaders({
  storage,
  maxUploadBytes: env.maxUploadBytes,
});

export { publicPath, UPLOAD_URL_PREFIX };
