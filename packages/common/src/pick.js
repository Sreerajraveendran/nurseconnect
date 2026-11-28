/**
 * Returns a copy of `source` containing only `keys` that are actually present.
 *
 * This is the guard against mass assignment: update handlers must never hand
 * `req.body` straight to Mongoose, or a caller can set fields the route never
 * intended to expose (`verified`, `blocked`, `role`, `password`, ...).
 */
export default function pick(source, keys) {
  if (!source || typeof source !== "object") return {};

  return keys.reduce((acc, key) => {
    if (Object.hasOwn(source, key) && source[key] !== undefined) {
      acc[key] = source[key];
    }
    return acc;
  }, {});
}
