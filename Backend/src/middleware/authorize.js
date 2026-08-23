import ApiError from "../utils/ApiError.js";

export const ROLES = Object.freeze({
  ADMIN: "admin",
  HOSPITAL: "hospital",
  USER: "user",
  NURSE: "nurse",
});

/**
 * Restricts a route to the given roles. Must run after `authenticate`.
 *
 *   router.get("/all", authenticate, authorize(ROLES.ADMIN), controller.list)
 */
export function authorize(...allowedRoles) {
  const allowed = new Set(allowedRoles.flat());

  return function authorizeRole(req, _res, next) {
    if (!req.principal) {
      return next(
        ApiError.unauthorized("Authentication must run before authorization"),
      );
    }
    if (!allowed.has(req.principal.role)) {
      return next(ApiError.forbidden());
    }
    return next();
  };
}

/**
 * Allows the request when the caller is an admin, or when they are acting on
 * their own record. `paramName` is the route param holding the target id.
 *
 * This is what stops one nurse from editing another nurse's profile while
 * still letting admins moderate any record.
 */
export function authorizeSelfOrAdmin(paramName = "id") {
  return function checkOwnership(req, _res, next) {
    if (!req.principal) return next(ApiError.unauthorized());
    if (req.principal.role === ROLES.ADMIN) return next();
    if (req.principal.id === String(req.params[paramName])) return next();
    return next(ApiError.forbidden());
  };
}

export default authorize;
