import { createStorage } from "@nurseconnect/common";
import env from "./env.js";

/** Upload storage (disk or S3) for this service - see @nurseconnect/common storage.js. */
const storage = createStorage(env.storageConfig);

export default storage;
