/**
 * Wraps an async route handler so a rejected promise reaches Express's error
 * pipeline instead of hanging the request. Every controller is wrapped in this,
 * which is what lets handlers `throw` and skip per-route try/catch entirely.
 */
export default function asyncHandler(handler) {
  return function wrapped(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
