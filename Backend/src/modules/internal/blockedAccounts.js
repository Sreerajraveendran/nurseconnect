import { logger, replaceBlockedAccounts } from "@nurseconnect/common";
import * as usersService from "../users/users.service.js";
import * as nursesService from "../nurses/nurses.service.js";

/**
 * Rebuilds the shared blocked-accounts set from the database at boot, so it is
 * correct even if Redis was flushed or blocks were changed while it was down.
 * (Live changes are pushed by users/nurses setBlocked as they happen.)
 */
export async function syncBlockedAccounts() {
  const [users, nurses] = await Promise.all([
    usersService.listBlockedIds(),
    nursesService.listBlockedIds(),
  ]);
  await replaceBlockedAccounts([...users, ...nurses]);
  logger.info(`Blocked accounts synced: ${users.length + nurses.length}`);
}
