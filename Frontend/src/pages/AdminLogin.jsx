import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { ROLES, useAuth, useNursedata, useUserdata } from "../store";

/**
 * Sign-in for the admin console.
 *
 * /Admin used to be a public page with no login; when it was put behind an
 * admin-only guard, no way to sign in as an admin was added - the public
 * modal only offers user and hospital - so the guard bounced everyone home.
 * The guard now sends visitors here instead, and back to where they were
 * heading once signed in. The server checks the role on every admin request.
 */
export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const role = useAuth((state) => state.role);
  const isSignedIn = useAuth((state) => state.isSignedIn)();
  const findUser = useUserdata((state) => state.findUser);

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname;
  const destination = from?.startsWith("/Admin") ? from : "/Admin";

  if (isSignedIn && role === ROLES.ADMIN) return <Navigate to={destination} replace />;

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    // Replace any other session (e.g. a nurse) rather than mixing the two.
    if (isSignedIn) {
      useNursedata.getState().logout();
      useUserdata.getState().logout();
    }

    const result = await findUser({ ...form, role: ROLES.ADMIN });
    setSubmitting(false);

    if (result.success) navigate(destination, { replace: true });
    else setError(result.message || "Sign-in failed");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white w-full max-w-md p-6 rounded-2xl shadow-2xl">
        <h2 className="text-xl font-bold text-center mb-2 text-gray-800">Admin Sign-in</h2>
        <p className="text-sm text-center text-gray-500 mb-6">NurseConnect admin console</p>

        {isSignedIn && role && role !== ROLES.ADMIN && (
          <p className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
            You are signed in as a {role}. Signing in here will end that session.
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            name="email"
            placeholder="Admin email"
            autoComplete="username"
            value={form.email}
            onChange={handleChange}
            className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="Password"
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange}
              className="w-full px-4 py-2 border rounded-md pr-10 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-3 flex items-center text-gray-500"
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
