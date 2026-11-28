import { z } from "zod";
import ApiError from "./ApiError.js";

/**
 * Reusable zod primitive for Mongo ids, so "not a valid ObjectId" is a 400 from
 * the validation layer rather than a 500 from a cast error inside Mongoose.
 *
 * A plain 24-hex check keeps this package free of a mongoose dependency. (It is
 * slightly stricter than ObjectId.isValid, which also accepts any 12-character
 * string - never a real id in this API.)
 */
export const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Must be a valid id");

/**
 * Validates and *replaces* the named request segments with their parsed
 * output, so handlers receive coerced, whitelisted data.
 *
 *   validate({ body: createJobSchema, params: z.object({ id: objectId }) })
 */
export default function validate(schemas) {
  return function runValidation(req, _res, next) {
    for (const segment of ["params", "query", "body"]) {
      const schema = schemas[segment];
      if (!schema) continue;

      const result = schema.safeParse(req[segment]);
      if (!result.success) {
        const details = result.error.issues.map((issue) => ({
          field: issue.path.join(".") || segment,
          message: issue.message,
        }));
        return next(ApiError.badRequest("Validation failed", details));
      }

      // req.query is a getter-only accessor in Express 5; assign in place.
      if (segment === "query") {
        for (const key of Object.keys(req.query)) delete req.query[key];
        Object.assign(req.query, result.data);
      } else {
        req[segment] = result.data;
      }
    }
    return next();
  };
}
