import { create } from "zustand";
import { persist } from "zustand/middleware";
import api, { toFailure } from "../api/client.js";
import { useAuth } from "./authStore.js";

/** Recruiter / hospital / admin accounts. */
export const useUserdata = create(
  persist(
    (set) => ({
      userData: [],
      user: null,
      allUsers: [],
      totalusers: null,
      totalhospitals: null,
      isAuthenticated: false,
      loginError: null,

      setUser: (user) => set({ user }),
      setUserData: (userData) => set({ userData }),

      logout: () => {
        useAuth.getState().signOut();
        set({ user: null, isAuthenticated: false, loginError: null });
      },

      CreateUser: async (create) => {
        const { name, number, email, password, image, location, address, role } =
          create;

        if (!name || !image || !email || !password || !location || !address) {
          return { success: false, message: "please fill all fields" };
        }

        const formData = new FormData();
        Object.entries({ name, number, email, password, image, address, location, role })
          .filter(([, value]) => value !== undefined && value !== null)
          .forEach(([key, value]) => formData.append(key, value));

        try {
          // Capture this before the request: an admin creating a hospital from
          // the admin console must keep their own session, so only a signed-out
          // caller (genuine self-registration) is signed in as the new account.
          const wasSignedOut = !useAuth.getState().isSignedIn();

          const { data } = await api.post("/home/register", formData);

          if (wasSignedOut) {
            // Self-registration signs the new account in: the recruiter form
            // navigates straight to the (now guarded) dashboard on success.
            useAuth.getState().signIn({ token: data.token, role: data.data.role });
            set({ user: data.data, isAuthenticated: true });
          }

          set((state) => ({ userData: [...state.userData, data.data] }));
          return { success: true, message: "user added" };
        } catch (error) {
          return toFailure(error, "Registration failed");
        }
      },

      findUser: async ({ email, password, role }) => {
        try {
          const { data } = await api.post("/home/login", { email, password, role });

          useAuth.getState().signIn({ token: data.token, role: data.data.role });
          set({ user: data.data, isAuthenticated: true, loginError: null });

          return { success: true, message: "Login successful", user: data.data };
        } catch (error) {
          const failure = toFailure(error, "Login failed");
          set({ loginError: failure.message });
          return failure;
        }
      },

      updateUser: async (id, updatedData) => {
        try {
          const formData = new FormData();
          Object.entries(updatedData)
            .filter(([, value]) => value !== undefined && value !== null)
            .forEach(([key, value]) => formData.append(key, value));

          const { data } = await api.put(`/home/update/${id}`, formData);

          set((state) => ({
            user: state.user?._id === id ? data.data : state.user,
            allUsers: state.allUsers.map((user) =>
              user._id === id ? data.data : user,
            ),
          }));

          return { success: true, data: data.data };
        } catch (error) {
          return toFailure(error, "Update failed");
        }
      },

      blockuser: async (id, block) => {
        try {
          const { data } = await api.put(`/home/block/${id}`, { block });

          set((state) => ({
            allUsers: state.allUsers.map((user) =>
              user._id === id ? { ...user, block } : user,
            ),
            userData: state.userData.map((user) =>
              user._id === id ? { ...user, block } : user,
            ),
          }));

          return { success: true, message: "Block status updated", data: data.data };
        } catch (error) {
          return toFailure(error, "Block update failed");
        }
      },

      usercount: async () => {
        try {
          const { data } = await api.get("/home/allusers");
          set({ totalusers: data.total });
        } catch (error) {
          return toFailure(error);
        }
      },

      hospitalcount: async () => {
        try {
          const { data } = await api.get("/home/allhospitals");
          set({ totalhospitals: data.total });
        } catch (error) {
          return toFailure(error);
        }
      },

      fetchusers: async () => {
        try {
          const { data } = await api.get("/home/totalUsers");
          set({ allUsers: data.data ?? [] });
        } catch (error) {
          return toFailure(error);
        }
      },

      fetchUser: async (id) => {
        try {
          const { data } = await api.get(`/home/${id}`);
          set({ user: data });
        } catch (error) {
          return toFailure(error);
        }
      },
    }),
    {
      name: "user-storage",
      // The account document is cached for rendering only; it is never treated
      // as proof of authentication.
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
    },
  ),
);

export default useUserdata;
