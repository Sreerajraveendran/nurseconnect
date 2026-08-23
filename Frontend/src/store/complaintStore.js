import { create } from "zustand";
import api, { toFailure } from "../api/client.js";

export const useComplaint = create((set) => ({
  allComplaints: [],
  complaintData: [],

  setComplaintData: (data) => set({ complaintData: data }),

  createComplaint: async ({ complaint, images = [] }) => {
    if (!complaint) {
      return { success: false, message: "Please describe the complaint." };
    }

    try {
      const formData = new FormData();
      formData.append("complaint", complaint);
      // The complainant is resolved from the auth token, not the form body.
      images.forEach((file) => formData.append("images", file));

      const { data } = await api.post("/complaint/create", formData);

      set((state) => ({ complaintData: [...state.complaintData, data.data] }));
      return { success: true, data: data.data };
    } catch (error) {
      return toFailure(error, "Failed to submit complaint");
    }
  },

  fetchAllComplaints: async () => {
    try {
      const { data } = await api.get("/complaint/all");
      set({ allComplaints: Array.isArray(data.data) ? data.data : [] });
    } catch (error) {
      return toFailure(error);
    }
  },

  complaintRead: async (id, read) => {
    try {
      await api.put(`/complaint/${id}/read`, { read });

      set((state) => ({
        allComplaints: state.allComplaints.map((comp) =>
          comp._id === id ? { ...comp, read } : comp,
        ),
      }));

      return { success: true };
    } catch (error) {
      return toFailure(error, "Update failed");
    }
  },
}));

export default useComplaint;
