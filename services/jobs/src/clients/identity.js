import { createInternalClient } from "@nurseconnect/common";
import env from "../config/env.js";

/**
 * Account data owned by the identity service. Jobs store the recruiter's id
 * (`user`) and applications the nurse's id; details are fetched per request
 * in one batched call, in place of the old populate().
 */
let client = createInternalClient({
  name: "identity",
  baseUrl: env.IDENTITY_URL,
  token: env.INTERNAL_API_TOKEN,
});

/** For tests: point at an in-process identity service. */
export function setIdentityClient(instance) {
  client = instance;
}

async function lookup(body) {
  return client.post("/internal/accounts/lookup", body);
}

/** Map of id -> public profile, for attachRefs. */
export async function usersById(ids) {
  const { users = [] } = await lookup({ userIds: ids });
  return new Map(users.map((u) => [String(u._id), u]));
}

export async function nursesById(ids) {
  const { nurses = [] } = await lookup({ nurseIds: ids });
  return new Map(nurses.map((n) => [String(n._id), n]));
}

/** Demo seeding: accounts by email. */
export async function accountsByEmail(emails) {
  const { users = [], nurses = [] } = await lookup({ emails });
  return new Map([...users, ...nurses].map((a) => [a.email, a]));
}
