import { createAuthenticate } from "@nurseconnect/common";
import env from "../config/env.js";

/**
 * Verifies the identity service's JWT locally and refuses blocked accounts via
 * the shared blocked-accounts set. `req.principal` is `{ id, role }`.
 */
export const { authenticate, optionalAuthenticate } = createAuthenticate({
  secret: env.JWT_SECRET,
});

export default authenticate;
