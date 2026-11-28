import { createInternalClient } from "@nurseconnect/common";
import env from "../config/env.js";

/** Accounts, owned by the identity service. Only the demo seeder needs them. */
let client = createInternalClient({
  name: "identity",
  baseUrl: env.IDENTITY_URL,
  token: env.INTERNAL_API_TOKEN,
});

export function setIdentityClient(instance) {
  client = instance;
}

export async function accountsByEmail(emails) {
  const { users = [], nurses = [] } = await client.post("/internal/accounts/lookup", { emails });
  return new Map([...users, ...nurses].map((a) => [a.email, a]));
}
