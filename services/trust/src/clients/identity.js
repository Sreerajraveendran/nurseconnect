import { createInternalClient } from "@nurseconnect/common";
import env from "../config/env.js";

/**
 * Access to account data owned by the identity service.
 *
 * Trust records store only account ids. Where the monolith used
 * `.populate("user", "name email image role")`, this service fetches the same
 * fields in one batched internal call per request and attaches them, so the
 * public response shapes are unchanged and always current (a nurse's
 * `verified` flag or new photo shows up immediately).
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

const unique = (values) => [...new Set(values.filter(Boolean).map(String))];

/** Profiles keyed by id: `{ users: Map, nurses: Map }`. */
export async function lookupAccounts({ userIds = [], nurseIds = [], emails = [] }) {
  const body = { userIds: unique(userIds), nurseIds: unique(nurseIds), emails: unique(emails) };
  if (!body.userIds.length && !body.nurseIds.length && !body.emails.length) {
    return { users: new Map(), nurses: new Map(), byEmail: new Map() };
  }

  const { users = [], nurses = [] } = await client.post("/internal/accounts/lookup", body);
  const byEmail = new Map();
  for (const account of [...users, ...nurses]) byEmail.set(account.email, account);
  return {
    users: new Map(users.map((u) => [String(u._id), u])),
    nurses: new Map(nurses.map((n) => [String(n._id), n])),
    byEmail,
  };
}

export async function findNurse(id) {
  const { nurses } = await lookupAccounts({ nurseIds: [id] });
  return nurses.get(String(id)) ?? null;
}

function pickFields(profile, fields) {
  if (!profile) return null; // same as populate() for a missing document
  const out = { _id: String(profile._id) };
  for (const field of fields) if (profile[field] !== undefined) out[field] = profile[field];
  return out;
}

/**
 * The populate() replacement. For each spec, swaps the id stored in
 * `doc[path]` for the account's selected fields (or null if it no longer
 * exists). Docs without that path are left untouched, as populate does.
 *
 *   await attachAccounts(reviews, [
 *     { path: "user",  kind: "users",  select: "name email image role" },
 *     { path: "nurse", kind: "nurses", select: "name email image verified" },
 *   ]);
 */
export async function attachAccounts(docs, specs) {
  const plain = docs.map((doc) => (typeof doc.toJSON === "function" ? doc.toJSON() : doc));

  const wanted = { users: [], nurses: [] };
  for (const { path, kind } of specs) {
    for (const doc of plain) if (doc[path]) wanted[kind].push(doc[path]);
  }

  const accounts = await lookupAccounts({ userIds: wanted.users, nurseIds: wanted.nurses });

  for (const { path, kind, select } of specs) {
    const fields = select.split(/\s+/).filter(Boolean);
    for (const doc of plain) {
      if (doc[path] == null) continue;
      doc[path] = pickFields(accounts[kind].get(String(doc[path])), fields);
    }
  }
  return plain;
}
