import { create } from "zustand";
import { persist } from "zustand/middleware";
import api, { toFailure } from "../api/client.js";

export const useAttendance = create(
  persist(
    (set) => ({
      newattendance: [],
      allAttendance: [],
      attendanceFromId: null,
      isLoading: false,
      error: null,

      setattendance: (newattendance) => set({ newattendance }),

      addAttendance: async (attendanceData, attendance) => {
        try {
          const { data } = await api.post("/attendance/create", {
            attendanceData,
            attendance,
          });

          // Previously `[...state.newattendance.res.data.data]`, which threw on
          // every call - the record was never added to local state.
          set((state) => ({ newattendance: [...state.newattendance, data] }));
          return { success: true, data };
        } catch (error) {
          return toFailure(error, "Failed to record attendance");
        }
      },

      getAttendance: async () => {
        try {
          const { data } = await api.get("/attendance/allAttendance");
          set({ allAttendance: Array.isArray(data.data) ? data.data : [] });
        } catch (error) {
          set({ allAttendance: [] });
          return toFailure(error);
        }
      },

      fetchattendancebyId: async (id) => {
        set({ isLoading: true, error: null });
        try {
          const { data } = await api.get(`/attendance/${id}`);
          set({ attendanceFromId: data.data, isLoading: false });
        } catch (error) {
          set({ error: error.message, isLoading: false });
          return toFailure(error);
        }
      },

      notificationPaymentStatus: async (id, payment) => {
        set({ isLoading: true, error: null });
        try {
          const { data } = await api.put(`/attendance/${id}/payment`, { payment });

          set((state) => ({
            isLoading: false,
            allAttendance: state.allAttendance.map((att) =>
              att._id === id ? { ...att, ...data.data } : att,
            ),
          }));

          return { success: true, data: data.data };
        } catch (error) {
          set({ isLoading: false, error: error.message });
          return toFailure(error);
        }
      },
    }),
    {
      name: "attendance-storage",
      partialize: (state) => ({ allAttendance: state.allAttendance }),
    },
  ),
);

export default useAttendance;
