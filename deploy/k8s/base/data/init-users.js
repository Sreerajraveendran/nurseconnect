/**
 * Creates (or updates) one MongoDB login per service, each limited to
 * readWrite on that service's own database - so a buggy or compromised
 * service cannot read or change another service's data.
 *
 * Runs automatically on a fresh data volume (mounted into
 * /docker-entrypoint-initdb.d, executed as the root user). On an existing
 * volume, run it once by hand:
 *
 *   docker compose exec mongo sh -c 'mongosh -u "$MONGO_INITDB_ROOT_USERNAME" \
 *     -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin \
 *     /docker-entrypoint-initdb.d/init-users.js'
 *
 * Idempotent: existing users get their password and roles reset to these.
 * Passwords come from the container environment (see docker-compose.yml).
 */
const SERVICES = [
  ["identity", "portal", "MONGO_IDENTITY_PASSWORD"],
  ["jobs", "nc_jobs", "MONGO_JOBS_PASSWORD"],
  ["trust", "nc_trust", "MONGO_TRUST_PASSWORD"],
  ["payments", "nc_payments", "MONGO_PAYMENTS_PASSWORD"],
  ["shifts", "nc_shifts", "MONGO_SHIFTS_PASSWORD"],
];

for (const [user, dbName, passwordVar] of SERVICES) {
  const pwd = process.env[passwordVar];
  if (!pwd) throw new Error(`${passwordVar} is not set`);

  // The user lives in its own database, so a connection string ending in
  // /<dbName> authenticates there by default.
  const target = db.getSiblingDB(dbName);
  const roles = [{ role: "readWrite", db: dbName }];
  if (target.getUser(user)) {
    target.updateUser(user, { pwd, roles });
    print(`updated mongo user ${user} (readWrite on ${dbName})`);
  } else {
    target.createUser({ user, pwd, roles });
    print(`created mongo user ${user} (readWrite on ${dbName})`);
  }
}
