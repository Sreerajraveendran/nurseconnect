import { createStorage } from "@nurseconnect/common";
import env from "./env.js";

/**
 * Writes complaint images and issued certificates to the same storage as every
 * other service; the gateway serves /uploads from one place.
 */
const storage = createStorage(env.storageConfig);

export default storage;
