import { create } from "zustand";
import { persist } from "zustand/middleware";
import api, { toFailure } from "../api/client.js";

export const useApplicationStore = create(
  persist(
    (set) => ({
      application: [],
      applicationData: [],
      isApplying: false,
      applyError: null,

      setApplication: (application) => set({ application }),
      setApplicationData: (applicationData) => set({ applicationData }),

      applyToJob: async ({ jobId }) => {
        set({ isApplying: true, applyError: null });
        try {
          // nurseId is no longer sent: the API attributes the application to
          // the authenticated nurse.
          const { data } = await api.post("/api/application", { jobId });

          // The previous version assigned an updater *function* as the value
          // here, so `application` was never actually an array.
          set((state) => ({
            application: [...state.application, data],
            isApplying: false,
          }));

          return data;
        } catch (error) {
          set({ applyError: error.message, isApplying: false });
          throw error;
        }
      },

      fechallApplications: async () => {
        try {
          const { data } = await api.get("/api/allapplications");
          set({ applicationData: Array.isArray(data.data) ? data.data : [] });
        } catch (error) {
          set({ applicationData: [] });
          return toFailure(error);
        }
      },

      jobaccepted: async (id, accepted) => {
        try {
          const { data } = await api.patch(`/api/${id}/accepted`, { accepted });
          return { success: true, data: data.data };
        } catch (error) {
          return toFailure(error, "Failed to update status");
        }
      },

      jobdisable: async (id, disabled) => {
        try {
          const { data } = await api.patch(`/api/${id}/disabled`, { disabled });
          return { success: true, data: data.data };
        } catch (error) {
          return toFailure(error, "Failed to update status");
        }
      },
    }),
    {
      name: "application-storage",
      partialize: (state) => ({ applicationData: state.applicationData }),
    },
  ),
);

export const useApplicationCountStore = create((set) => ({
  applicationCounts: [],
  loading: false,
  error: null,

  fetchApplicationCounts: async () => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get("/api/application-counts");
      set({ applicationCounts: data, loading: false });
    } catch (error) {
      set({ error: error.message, loading: false });
    }
  },
}));
