import { create } from "zustand";
import api from "../api/client.js";

export const usePhoneValidation = create((set) => ({
  phoneStatus: null,
  loading: false,
  error: null,

  validatePhone: async (phone) => {
    set({ loading: true, error: null, phoneStatus: null });
    try {
      const { data } = await api.get("/verif/validate-phone", { params: { phone } });
      set({ phoneStatus: data, loading: false });
    } catch (error) {
      set({ error: error.message, loading: false });
    }
  },
}));

export const useEmailVerification = create((set) => ({
  email: "",
  code: "",
  isCodeSent: false,
  isVerified: false,
  loading: false,
  error: null,

  setEmail: (email) => set({ email }),

  // Clears only the message: reset() would also forget the email the code
  // was sent to, and the next verify would go out with an empty email.
  clearError: () => set({ error: null }),

  sendCode: async (email) => {
    set({ loading: true, error: null });
    try {
      await api.post("/mail/send-code", { email });
      set({ isCodeSent: true, email });
      return { success: true };
    } catch (error) {
      set({ error: error.message });
      return { success: false, message: error.message };
    } finally {
      set({ loading: false });
    }
  },

  verifyCode: async (email, code) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post("/mail/verify-code", { email, code });
      set({ isVerified: true });
      return data;
    } catch (error) {
      set({ error: error.message });
      return { success: false, message: error.message };
    } finally {
      set({ loading: false });
    }
  },

  reset: () =>
    set({
      email: "",
      code: "",
      isCodeSent: false,
      isVerified: false,
      loading: false,
      error: null,
    }),
}));
