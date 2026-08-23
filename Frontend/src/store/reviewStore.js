import { create } from "zustand";
import api, { toFailure } from "../api/client.js";

export const useReview = create((set) => ({
  allreviews: [],
  reviewData: [],

  setReview: (rev) => set({ reviewData: rev }),

  createReview: async ({ nurseId, rating, review }) => {
    if (!nurseId || !rating) {
      return { success: false, message: "Please fill all fields" };
    }

    try {
      // The reviewer is the authenticated caller; no user id is sent.
      const { data } = await api.post("/ratings/create", {
        nurse: nurseId,
        rating,
        review,
      });

      set((state) => ({ reviewData: [...state.reviewData, data.data] }));
      return { success: true, data: data.data };
    } catch (error) {
      return toFailure(error, "Failed to submit review");
    }
  },

  fetchallReviews: async () => {
    try {
      const { data } = await api.get("/ratings/getreviews");
      // The endpoint returns the list under `total`; `data` is the new alias.
      set({ allreviews: data.data ?? data.total ?? [] });
    } catch (error) {
      return toFailure(error);
    }
  },
}));

export default useReview;
