import { create } from "zustand";
import { persist } from "zustand/middleware";
import { clearToken, getToken, setToken } from "../api/client.js";

export const ROLES = Object.freeze({
  ADMIN: "admin",
  HOSPITAL: "hospital",
  USER: "user",
  NURSE: "nurse",
});

/**
 * The single source of truth for "who is signed in".
 *
 * Only `role` is persisted, for rendering decisions. Authentication itself
 * rests on the token, which the server validates on every request - so unlike
 * the previous `isAuthenticated` boolean in localStorage, editing this in
 * devtools grants nothing.
 */
export const useAuth = create(
  persist(
    (set) => ({
      role: null,

      signIn: ({ token, role }) => {
        setToken(token);
        set({ role });
      },

      signOut: () => {
        clearToken();
        set({ role: null });
        try {
          sessionStorage.clear();
        } catch {
          /* ignore */
        }
      },

      /** True only when a token actually exists. */
      isSignedIn: () => Boolean(getToken()),
    }),
    {
      name: "nc.auth",
      partialize: (state) => ({ role: state.role }),
    },
  ),
);

export default useAuth;
