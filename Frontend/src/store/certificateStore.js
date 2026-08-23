import { create } from "zustand";
import api, { toFailure } from "../api/client.js";

export const useCertificate = create((set) => ({
  certificateData: [],
  certificate: "",
  allrequests: [],
  loading: false,
  error: null,

  setCertificate: (certif) => set({ certificate: certif }),

  createRequest: async ({ email, optionaldata }) => {
    try {
      // The requesting nurse is taken from the auth token.
      const { data } = await api.post("/certificate/request", { email, optionaldata });

      set((state) => ({ certificateData: [...state.certificateData, data.data] }));
      return { success: true, data: data.data };
    } catch (error) {
      return toFailure(error, "Failed to create request");
    }
  },

  updateCertificatePdf: async ({ id, pdfFile }) => {
    if (!id || !pdfFile) {
      return { success: false, message: "Certificate ID and PDF are required" };
    }

    set({ loading: true, error: null });

    try {
      const formData = new FormData();
      formData.append("certificate", pdfFile);

      const { data } = await api.put(`/certificate/update/${id}`, formData);

      set((state) => ({
        certificateData: state.certificateData.map((cert) =>
          cert._id === id ? data.data : cert,
        ),
        allrequests: state.allrequests.map((cert) =>
          cert._id === id ? data.data : cert,
        ),
        loading: false,
      }));

      return { success: true, data: data.data };
    } catch (error) {
      set({ loading: false, error: error.message });
      return toFailure(error, "Update failed");
    }
  },

  fetchallRequest: async () => {
    try {
      const { data } = await api.get("/certificate/allRequests");
      set({ allrequests: Array.isArray(data) ? data : (data.data ?? []) });
    } catch (error) {
      return toFailure(error);
    }
  },
}));

export default useCertificate;
