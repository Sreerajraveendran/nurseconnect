import { onUnauthorized } from "../api/client.js";
import { stopStream } from "../realtime/stream.js";
import { useNursedata } from "./nurseStore.js";
import { useUserdata } from "./userStore.js";

/**
 * Ends the whole session when the API rejects the token.
 *
 * api/client.js drops the token on any 401 (expired, signed with an old
 * secret, or for an account that no longer exists). Without this, the stores
 * kept the old role and profile: the navbar still looked signed in, but every
 * protected page bounced back to "/" because the token was gone.
 *
 * Both logouts are idempotent, so a burst of 401s from parallel requests
 * (the pages poll) is harmless.
 */
let installed = false;

export function installSessionGuard() {
  if (installed) return;
  installed = true;

  onUnauthorized(() => {
    stopStream();
    useNursedata.getState().logout();
    useUserdata.getState().logout();
  });
}
