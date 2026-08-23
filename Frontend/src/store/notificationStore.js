import { create } from "zustand";
import { persist } from "zustand/middleware";
import api, { toFailure } from "../api/client.js";

export const useNotificationStore = create(
  persist(
    (set) => ({
      notifications: [],
      allnotifications: [],
      statusMap: {},

      setnotification: (notifications) => set({ notifications }),
      setallnotification: (allnotifications) => set({ allnotifications }),

      setApplicantStatus: (applicantId, status) =>
        set((state) => ({
          statusMap: { ...state.statusMap, [applicantId]: status },
        })),

      addNotification: async (notificationdata, otp, description, accepted, read, date) => {
        try {
          const { data } = await api.post("/notifications/createNotification", {
            notificationdata,
            description,
            otp,
            accepted,
            read,
            date,
          });

          set((state) => ({ notifications: [...state.notifications, data.data] }));
          return { success: true, data: data.data };
        } catch (error) {
          return toFailure(error, "Failed to create notification");
        }
      },

      getNotifications: async () => {
        try {
          const { data } = await api.get("/notifications/getnotifications");
          set({ allnotifications: Array.isArray(data.data) ? data.data : [] });
        } catch (error) {
          set({ allnotifications: [] });
          return toFailure(error);
        }
      },

      notificationUpdate: async (id, read) => {
        try {
          await api.patch(`/notifications/${id}/read`, { read });

          set((state) => ({
            allnotifications: state.allnotifications.map((notif) =>
              notif._id === id ? { ...notif, read } : notif,
            ),
          }));

          return { success: true };
        } catch (error) {
          return toFailure(error, "Update failed");
        }
      },

      attendanceUpdate: async (id, attendance) => {
        try {
          await api.put(`/notifications/${id}/attendance`, { attendance });

          set((state) => ({
            allnotifications: state.allnotifications.map((notif) =>
              notif._id === id ? { ...notif, attendance } : notif,
            ),
          }));

          return { success: true };
        } catch (error) {
          return toFailure(error, "Update failed");
        }
      },

      reportUpdate: async (id, report) => {
        try {
          await api.put(`/notifications/${id}/report`, { report });

          set((state) => ({
            allnotifications: state.allnotifications.map((notif) =>
              notif._id === id ? { ...notif, report } : notif,
            ),
          }));

          return { success: true };
        } catch (error) {
          return toFailure(error, "Update failed");
        }
      },
    }),
    {
      name: "notification-storage",
      partialize: (state) => ({ statusMap: state.statusMap }),
    },
  ),
);

export default useNotificationStore;
