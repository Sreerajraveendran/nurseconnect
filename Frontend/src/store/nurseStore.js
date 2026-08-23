import { create } from "zustand";
import { persist } from "zustand/middleware";
import api, { toFailure } from "../api/client.js";
import { ROLES, useAuth } from "./authStore.js";

export const useNursedata = create(
  persist(
    (set) => ({
      NurseData: [],
      Nurse: null,
      allNurses: [],
      stripeOnboardingUrl: null,
      totalNurses: null,
      isAuthenticated: false,
      loginError: null,

      setUser: (nurse) => set({ Nurse: nurse }),
      setUserData: (NurseData) => set({ NurseData }),

      logout: () => {
        useAuth.getState().signOut();
        set({ Nurse: null, NurseData: [], isAuthenticated: false, loginError: null });
        try {
          localStorage.removeItem("nurse-storage");
        } catch {
          /* ignore */
        }
      },

      CreateNurse: async (create) => {
        const { name, email, password, phone } = create;
        if (!name || !phone || !email || !password) {
          return { success: false, message: "Please fill all fields" };
        }

        // Only a signed-out caller is signed in as the new account, so an admin
        // creating a nurse does not lose their own session.
        const wasSignedOut = !useAuth.getState().isSignedIn();

        try {
          const { data } = await api.post("/nurse/register", {
            name,
            email,
            password,
            phone,
          });

          if (wasSignedOut) {
            useAuth.getState().signIn({ token: data.token, role: ROLES.NURSE });
            set({ Nurse: data.data, isAuthenticated: true });
          }

          set((state) => ({ NurseData: [...state.NurseData, data.data] }));
          return { success: true, message: "User added" };
        } catch (error) {
          return toFailure(error, "Registration failed");
        }
      },

      nurseLogin: async ({ email, password }) => {
        try {
          const { data } = await api.post("/nurse/login", { email, password });

          useAuth.getState().signIn({ token: data.token, role: ROLES.NURSE });
          set({ Nurse: data.data, isAuthenticated: true, loginError: null });

          return { success: true, message: "Login successful", nurse: data.data };
        } catch (error) {
          const failure = toFailure(error, "Login failed");
          set({ loginError: failure.message });
          return failure;
        }
      },

      updateNurse: async (id, updateData) => {
        try {
          const formData = new FormData();
          for (const [key, value] of Object.entries(updateData)) {
            if (value === undefined || value === null) continue;
            if (Array.isArray(value)) value.forEach((item) => formData.append(key, item));
            else formData.append(key, value);
          }

          const { data } = await api.put(`/nurse/update/${id}`, formData);
          const updated = data.data ?? data.message;

          set({ Nurse: updated });
          return { success: true, data: updated };
        } catch (error) {
          return toFailure(error, "Update failed");
        }
      },

      /** Admin-only moderation flags share one updater. */
      ...["verified", "blocked", "agreement"].reduce((actions, flag) => {
        const endpoint = { verified: "verify", blocked: "block", agreement: "agreement" }[
          flag
        ];
        const actionName = { verified: "verifynurse", blocked: "blocknurse", agreement: "agreementnurse" }[
          flag
        ];

        actions[actionName] = async (id, value) => {
          try {
            const { data } = await api.put(`/nurse/${endpoint}/${id}`, { [flag]: value });

            set((state) => ({
              NurseData: state.NurseData.map((nurse) =>
                nurse._id === id ? { ...nurse, [flag]: value } : nurse,
              ),
              allNurses: state.allNurses.map((nurse) =>
                nurse._id === id ? { ...nurse, [flag]: value } : nurse,
              ),
              Nurse:
                state.Nurse?._id === id ? { ...state.Nurse, [flag]: value } : state.Nurse,
            }));

            return { success: true, message: `${flag} updated`, data: data.data };
          } catch (error) {
            return toFailure(error, `${flag} update failed`);
          }
        };

        return actions;
      }, {}),

      nursecount: async () => {
        try {
          const { data } = await api.get("/nurse/allnurse");
          set({ totalNurses: data.total });
        } catch (error) {
          return toFailure(error);
        }
      },

      fetchallnurse: async () => {
        try {
          const { data } = await api.get("/nurse/fetchnurses");
          // This endpoint returns a bare array. The previous code read
          // `res.data.data`, which was always undefined - so the admin nurse
          // list silently rendered empty.
          set({ allNurses: Array.isArray(data) ? data : (data.data ?? []) });
        } catch (error) {
          return toFailure(error);
        }
      },

      fetchNurse: async (id) => {
        try {
          const { data } = await api.get(`/nurse/${id}`);
          set({ Nurse: data });
        } catch (error) {
          return toFailure(error);
        }
      },
    }),
    {
      name: "userdata-storage",
      partialize: (state) => ({
        Nurse: state.Nurse,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);

export default useNursedata;
