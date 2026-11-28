import { createInternalClient } from "@nurseconnect/common";
import env from "../config/env.js";

/**
 * Account data owned by the identity service. Payments stores only account
 * ids; names and images are fetched per request, and a nurse's Stripe Connect
 * account id is read and written on the nurse record through these calls.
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

/** `{ id, name, email, stripeAccountId }`, or null if the nurse does not exist. */
export async function findPayoutProfile(nurseId) {
  try {
    return await client.get(`/internal/nurses/${nurseId}/payout-profile`);
  } catch (error) {
    if (error.upstreamStatus === 404) return null;
    throw error;
  }
}

export async function attachStripeAccount(nurseId, stripeAccountId) {
  await client.put(`/internal/nurses/${nurseId}/stripe-account`, { stripeAccountId });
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
