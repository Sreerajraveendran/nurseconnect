import { createAuthenticate } from "@nurseconnect/common";
import env from "../config/env.js";

/**
 * Verifies the identity service's JWT locally and refuses blocked accounts via
 * the shared blocked-accounts set. No identity database access.
 *
 * `req.principal` is `{ id, role }` - unlike the monolith there is no
 * `account` document; ask the identity client when more is needed.
 */
export const { authenticate, optionalAuthenticate } = createAuthenticate({
  secret: env.JWT_SECRET,
});

export default authenticate;
