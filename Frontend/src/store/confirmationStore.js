import { create } from "zustand";
import { persist } from "zustand/middleware";
import api, { toFailure } from "../api/client.js";

export const useConfirmation = create(
  persist(
    (set) => ({
      confirmation: [],
      allconfirmations: [],
      loading: false,
      error: null,

      setconfirmation: (confirmation) => set({ confirmation }),

      addConfirmation: async (notificationdata, confirms) => {
        try {
          const { data } = await api.post("/confirmation/decision", {
            notificationdata,
            confirms,
          });

          // The create endpoint returns the document directly.
          set((state) => ({ confirmation: [...state.confirmation, data] }));
          return { success: true, data };
        } catch (error) {
          return toFailure(error, "Failed to record decision");
        }
      },

      getConfirms: async () => {
        try {
          const { data } = await api.get("/confirmation/allConfirmation");
          set({ allconfirmations: Array.isArray(data.data) ? data.data : [] });
        } catch (error) {
          set({ allconfirmations: [] });
          return toFailure(error);
        }
      },

      updateConfirmation: async (id, updates) => {
        set({ loading: true, error: null });
        try {
          const { data } = await api.patch(`/confirmation/${id}/update`, updates);
          const updated = data.data;

          set((state) => ({
            confirmation: state.confirmation
              .map((item) => (item._id === id ? updated : item))
              .filter((item) => !item?.hidden),
            allconfirmations: state.allconfirmations.map((item) =>
              item._id === id ? { ...item, ...updates } : item,
            ),
            loading: false,
          }));

          return { success: true, data: updated };
        } catch (error) {
          set({ error: error.message, loading: false });
          return toFailure(error, "Failed to update confirmation");
        }
      },
    }),
    {
      name: "confirmation-storage",
      partialize: (state) => ({ confirmation: state.confirmation }),
    },
  ),
);

export default useConfirmation;
