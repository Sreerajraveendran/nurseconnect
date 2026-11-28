import { createAuthenticate } from "@nurseconnect/common";
import env from "../config/env.js";

/** The identity service's JWT, verified locally; blocked accounts refused. */
export const { authenticate } = createAuthenticate({ secret: env.JWT_SECRET });

export default authenticate;
