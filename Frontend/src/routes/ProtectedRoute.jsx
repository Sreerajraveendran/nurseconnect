import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../store/authStore.js";
import { getToken } from "../api/client.js";

/**
 * Route guard.
 *
 * This is a usability measure, not a security boundary: it stops the admin
 * screens from rendering for signed-out or wrong-role visitors. The actual
 * enforcement is server-side, where every admin endpoint now requires an admin
 * token - so bypassing this in devtools reveals an empty shell, not data.
 */
export default function ProtectedRoute({ allow, redirectTo = "/" }) {
  const role = useAuth((state) => state.role);
  const location = useLocation();

  const hasToken = Boolean(getToken());
  if (!hasToken) {
    return <Navigate to={redirectTo} replace state={{ from: location }} />;
  }

  if (allow && !allow.includes(role)) {
    return <Navigate to={redirectTo} replace state={{ from: location }} />;
  }

  return <Outlet />;
}
