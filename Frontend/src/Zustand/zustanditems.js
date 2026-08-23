import { create } from "zustand";
import { persist } from "zustand/middleware";
import axios from "axios";
import { BASE_URL } from "../../config";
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
      logout: () => set({ user: null }),
      setUserData: (userData) => set({ userData }),
      CreateUser: async (create) => {
        const {
          name,
          number,
          email,
          password,
          image,
          location,
          address,
          role,
        } = create;
        if (!name || !image || !email || !password || !location || !address) {
          return { success: false, message: "please fill all fields" };
        }
        const formData = new FormData();
        formData.append("name", name);
        formData.append("number", number);
        formData.append("email", email);
        formData.append("password", password);
        formData.append("image", image);
        formData.append("address", address);
        formData.append("location", location);
        formData.append("role", role);
        const res = await fetch(`${BASE_URL}/home/register`, {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (data.success) {
          set({
            user: data.data,
            userData: (state) => [...state.userData, data.data],
            isAuthenticated: true,
          });
          return { success: true, message: "user added" };
        } else {
          return {
            success: false,
            message: data.message || "Registration failed",
          };
        }
      },

      blockuser: async (id, block) => {
        try {
          const res = await axios.put(`${BASE_URL}/home/block/${id}`, {
            block,
          });
          if (res.data.success) {
            set((state) => ({
              userData: state.userData.map((user) =>
                user._id === id ? { ...user, block } : user,
              ),
              allUsers: {
                ...state.allUsers,
                data: state.allUsers.data.map((user) =>
                  user._id === id ? { ...user, block } : user,
                ),
              },
            }));

            return {
              success: true,
              message: "Block status updated successfully",
            };
          } else {
            return {
              success: false,
              message: res.data.message || "Block update failed",
            };
          }
        } catch (error) {
          return { success: false, message: error.message };
        }
      },

      updateUser: async (id, updatedData) => {
        try {
          const formData = new FormData();

          // Append each field only if present
          for (const key in updatedData) {
            if (updatedData[key]) {
              formData.append(key, updatedData[key]);
            }
          }

          const res = await axios.put(
            `${BASE_URL}/home/update/${id}`,
            formData,
            {
              headers: {
                "Content-Type": "multipart/form-data",
              },
            },
          );

          set((state) => ({
            allUsers: Array.isArray(state.allUsers)
              ? state.allUsers.map((user) =>
                  user._id === id ? res.data.data : user,
                )
              : [], // fallback to empty array if not array
            user: res.data.data,
          }));
          return { success: true, data: res.data.data };
        } catch (error) {
          console.error("Update error:", error.message);
          return {
            success: false,
            message: error.response?.data?.message || "Update failed",
          };
        }
      },
      usercount: async () => {
        try {
          const res = await axios.get(`${BASE_URL}/home/allusers`);
          set({ totalusers: res.data.total });
        } catch (error) {
          return { success: false, message: error.message };
        }
      },
      hospitalcount: async () => {
        try {
          const res = await axios.get(`${BASE_URL}/home/allhospitals`);
          set({ totalhospitals: res.data.total });
        } catch (error) {
          return { success: false, message: error.message };
        }
      },
      fetchusers: async () => {
        try {
          const res = await axios.get(`${BASE_URL}/home/totalUsers`);
          set({ allUsers: res.data }); // Store data in state
        } catch (error) {
          console.error("Failed to fetch users:", error);
          return { success: false, message: error.message };
        }
      },
      fetchUser: async (id) => {
        try {
          const res = await axios.get(`${BASE_URL}/home/${id}`);
          set(() => ({ user: res.data }));
        } catch (err) {
          console.error("Error fetching user:", err);
        }
      },
      findUser: async ({ email, password, role }) => {
        try {
          const res = await fetch(`${BASE_URL}/home/login`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ email, password, role }),
          });
          if (res.status === 403) {
            const data = await res.json();
            set({ loginError: data.message }); // Show blocked message in UI
            return { success: false, message: data.message };
          }
          const data = await res.json();
          if (data.success && data.data) {
            set({ user: data.data, isAuthenticated: true, loginError: null });
            return {
              success: true,
              message: "Login successful",
              user: data.data,
            };
          } else {
            set({ loginError: data.message });
            return { success: false, message: data.message };
          }
        } catch (error) {
          set({ loginError: "Server error, please try again later." });
          return { success: false, message: "Server error" };
        }
      },
    }),
    {
      name: "user-storage", // localStorage key
      getStorage: () => localStorage,
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
export const usejobdetails = create((set) => ({
  jobs: [],
  jobFromId: [],
  isLoading: false,
  error: null,
  setjobs: (jobs) => set({ jobs }),
  createjob: async (jobData) => {
    const {
      title,
      description,
      category,
      location,
      level,
      salary,
      coordinates,
      user,
    } = jobData;

    if (
      !title ||
      !description ||
      !category ||
      !location ||
      !level ||
      !salary ||
      !coordinates
    ) {
      return { success: false, message: "please fill all fields" };
    }
    const res = await fetch(`${BASE_URL}/job/add`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(jobData),
    });
    const data = await res.json();
    set((state) => ({ jobs: [...state.jobs, data.data] }));
    return { success: true, message: "product created successfully" };
  },
  blockjob: async (id, blocked) => {
    try {
      const res = await axios.put(`${BASE_URL}/job/block/${id}`, {
        blocked,
      });
      if (res.data.success) {
        set((state) => ({
          jobs: state.jobs.map((job) =>
            job._id === id ? { ...job, blocked } : job,
          ),
          jobFromId: state.jobFromId.map((job) =>
            job._id === id ? { ...job, blocked } : job,
          ),
        }));
        return {
          success: true,
          message: "Block status updated successfully",
        };
      } else {
        return {
          success: false,
          message: res.data.message || "Block update failed",
        };
      }
    } catch (error) {
      console.error("Update block status error:", error);
    }
  },
  fetchjobs: async () => {
    try {
      const res = await fetch(`${BASE_URL}/job/alljobs`);
      const data = await res.json();

      if (Array.isArray(data.data)) {
        set({ jobs: data.data });
      } else {
        console.error("Expected an array for jobs, but got:", data.data);
        set({ jobs: [] });
      }
    } catch (error) {
      console.error("Error fetching jobs:", error);
    }
  },

  fetchjobByid: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch(`${BASE_URL}/job/job/${id}`);
      if (!res.ok) {
        const errorResult = await res.json(); // Attempt to parse error body
        throw new Error(
          errorResult.message || `HTTP error! status: ${res.status}`,
        );
      }
      const result = await res.json();
      if (result.success) {
        set({ jobFromId: result.data, isLoading: false, error: null });
      } else {
        console.error("Job not found:", result.message);
        set({ error: result.message, isLoading: false, jobFromId: null });
      }
    } catch (error) {
      console.error("Failed to fetch job:", error);
      set({ error: error.message, isLoading: false, jobFromId: null });
    }
  },
  jobvisiblity: async (id, hidden) => {
    const res = await fetch(`${BASE_URL}/job/${id}/hide`, {
      method: "PATCH",
      headers: {
        "Content-type": "application/json",
      },
      body: JSON.stringify({ hidden }),
    });

    const data = await res.json();

    if (!data.success) return { success: false, message: data.message };

    set((state) => ({
      jobs: state.jobs.map((job) =>
        job._id === id ? { ...job, hidden: data.data.hidden } : job,
      ),
    }));
  },
}));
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
      logout: () => {
        (set({
          Nurse: null,
          NurseData: [],
          isAuthenticated: false,
          loginError: null,
        }),
          sessionStorage.clear());
        localStorage.removeItem("nurse-storage");
      },
      setUserData: (NurseData) => set({ NurseData }),

      CreateNurse: async (create) => {
        const { name, email, password, phone } = create;
        if (!name || !phone || !email || !password) {
          return { success: false, message: "Please fill all fields" };
        }

        try {
          const res = await fetch(`${BASE_URL}/nurse/register`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json", // Ensure backend can parse the body
            },
            body: JSON.stringify({ name, email, password, phone }),
          });

          const data = await res.json();

          if (data.success) {
            set((state) => ({
              Nurse: data.data,
              NurseData: [...state.NurseData, data.data],
              isAuthenticated: true,
            }));
            return { success: true, message: "User added" };
          } else {
            return {
              success: false,
              message: data.message || "Registration failed",
            };
          }
        } catch (err) {
          return { success: false, message: "Server error" };
        }
      },

      updateNurse: async (id, updateData) => {
        set({ loading: true, error: null, stripeOnboardingUrl: null });

        try {
          const formData = new FormData();
          for (const key in updateData) {
            const value = updateData[key];
            if (value !== undefined && value !== null) {
              if (Array.isArray(value)) {
                value.forEach((item) => {
                  formData.append(key, item);
                });
              } else {
                formData.append(key, value);
              }
            }
          }

          const res = await fetch(`${BASE_URL}/nurse/update/${id}`, {
            method: "PUT",
            body: formData,
          });

          const data = await res.json();

          if (!data.status) return { success: false, message: data.message };

          set(() => ({
            Nurse: data.message,
          }));

          return { success: true, data: data.message };
        } catch (error) {
          return { success: false, message: error.message };
        }
      },
      verifynurse: async (id, verified) => {
        try {
          const res = await axios.put(`${BASE_URL}/nurse/verify/${id}`, {
            verified,
          });
          if (res.data.success) {
            set((state) => ({
              NurseData: state.NurseData.map((nurse) =>
                nurse._id === id ? { ...nurse, verified } : nurse,
              ),
              allNurses: state.allNurses.map((nurse) =>
                nurse._id === id ? { ...nurse, verified } : nurse,
              ),
            }));
            return {
              success: true,
              message: "verify status updated successfully",
            };
          } else {
            return {
              success: false,
              message: res.data.message || "verify update failed",
            };
          }
        } catch (error) {
          console.error("Update verification status error:", error);
        }
      },
      blocknurse: async (id, blocked) => {
        try {
          const res = await axios.put(`${BASE_URL}/nurse/block/${id}`, {
            blocked,
          });

          if (res.data.success) {
            set((state) => ({
              NurseData: state.NurseData.map((nurse) =>
                nurse._id === id ? { ...nurse, blocked } : nurse,
              ),
              allNurses: state.allNurses.map((nurse) =>
                nurse._id === id ? { ...nurse, blocked } : nurse,
              ),
            }));
            return {
              success: true,
              message: "Block status updated successfully",
            };
          } else {
            return {
              success: false,
              message: res.data.message || "Block update failed",
            };
          }
        } catch (error) {
          console.error("Update block status error:", error);
        }
      },
      agreementnurse: async (id, agreement) => {
        try {
          const res = await axios.put(`${BASE_URL}/nurse/agreement/${id}`, {
            agreement,
          });

          if (res.data.success) {
            set((state) => ({
              NurseData: state.NurseData.map((nurse) =>
                nurse._id === id ? { ...nurse, agreement } : nurse,
              ),
              allNurses: state.allNurses.map((nurse) =>
                nurse._id === id ? { ...nurse, agreement } : nurse,
              ),
            }));
            return {
              success: true,
              message: "agreement status updated successfully",
            };
          } else {
            return {
              success: false,
              message: res.data.message || "Block update failed",
            };
          }
        } catch (error) {
          console.error("Update block status error:", error);
        }
      },
      nursecount: async () => {
        try {
          const res = await axios.get(`${BASE_URL}/nurse/allnurse`);
          set({ totalNurses: res.data.total });
        } catch (error) {
          return { success: false, message: error.message };
        }
      },
      fetchallnurse: async () => {
        try {
          const res = await axios.get(`${BASE_URL}/nurse/fetchnurses`);
          set({ allNurses: res.data.data || [] });
        } catch (error) {
          return { success: false, message: error.message };
        }
      },
      fetchNurse: async (id) => {
        try {
          const res = await axios.get(`${BASE_URL}/nurse/${id}`);
          set(() => ({ Nurse: res.data }));
        } catch (err) {
          console.error("Error fetching nurse:", err);
        }
      },
      nurseLogin: async ({ email, password }) => {
        try {
          const res = await fetch(`${BASE_URL}/nurse/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
          });

          // Check if status is 403 for blocked user
          if (res.status === 403) {
            const data = await res.json();
            set({ loginError: data.message }); // Show blocked message in UI
            return { success: false, message: data.message };
          }

          const data = await res.json();

          if (data.success && data.data) {
            set({ Nurse: data.data, isAuthenticated: true, loginError: null });
            return {
              success: true,
              message: "Login successful",
              nurse: data.data,
            };
          } else {
            set({ loginError: data.message });
            return { success: false, message: data.message };
          }
        } catch (error) {
          set({ loginError: "Server error, please try again later." });
          return { success: false, message: "Server error" };
        }
      },
    }),

    {
      name: "userdata-storage", // key in localStorage
      getStorage: () => localStorage, // can use sessionStorage if preferred
    },
  ),
);
export const useApplicationStore = create(
  persist((set, get) => ({
    application: [],
    applicationData: [],
    isApplying: false,
    applyError: null,
    setApplication: (application) => set({ application }),
    setApplicationData: (applicationData) => set({ applicationData }),
    applyToJob: async ({ nurseId, jobId }) => {
      set({ isApplying: true, applyError: null });
      try {
        const response = await fetch(`${BASE_URL}/api/application`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ nurseId, jobId }),
        });
        const data = await response.json();
        set({
          application: (state) => [...state.application, data],
          isApplying: false,
        });
        return data;
      } catch (err) {
        console.error("applyToJob failed:", err);
        set({
          applyError: err.response?.data?.error || err.message,
          isApplying: false,
        });
        throw err;
      }
    },
    fetchApplicationsbyOne: async () => {
      if (!recruiter?.id) {
        console.error("Recruiter not logged in");
        return;
      }

      try {
        const { data } = await axios.get(
          `${BASE_URL}/api/applications?recruiterId=${recruiter.id}`,
        );
        set({ applications: data });
      } catch (err) {
        console.error("fetchApplications failed:", err);
      }
    },
    fechallApplications: async () => {
      const res = await fetch(`${BASE_URL}/api/allapplications`);
      const data = await res.json();
      if (Array.isArray(data.data)) {
        set({ applicationData: data.data });
      } else {
        console.error(
          "Expected an array for allApplications, but got:",
          data.data,
        );
        set({ applicationData: [] });
      }
    },

    jobaccepted: async (id, accepted) => {
      try {
        const res = await fetch(`${BASE_URL}/api/${id}/accepted`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ accepted }),
        });

        const data = await res.json();

        if (!res.ok || !data.success) {
          return {
            success: false,
            message: data.message || "Failed to update status",
          };
        }

        return { success: true, data: data.data };
      } catch (error) {
        console.error("Fetch error:", error);
        return { success: false, message: "Network or server error" };
      }
    },
    jobdisable: async (id, disabled) => {
      try {
        const res = await fetch(`${BASE_URL}/api/${id}/disabled`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ disabled }),
        });

        const data = await res.json();

        if (!res.ok || !data.success) {
          return {
            success: false,
            message: data.message || "Failed to update status",
          };
        }

        return { success: true, data: data.data };
      } catch (error) {
        console.error("Fetch error:", error);
        return { success: false, message: "Network or server error" };
      }
    },
  })),
);
export const useApplicationCountStore = create((set) => ({
  applicationCounts: [],
  loading: false,
  error: null,

  fetchApplicationCounts: async () => {
    set({ loading: true, error: null });
    try {
      const res = await fetch(`${BASE_URL}/api/application-counts`);
      if (!res.ok) throw new Error("Failed to fetch application counts");
      const data = await res.json();
      set({ applicationCounts: data, loading: false });
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },
}));
export const useNotificationStore = create(
  persist((set) => ({
    notifications: [],
    allnotifications: [],
    statusMap: {},
    setnotification: (notifications) => set({ notifications }),
    setallnotification: (allnotifications) => set({ allnotifications }),

    addNotification: async (
      notificationdata,
      otp,
      description,
      accepted,
      read,
      date,
    ) => {
      try {
        const res = await axios.post(
          `${BASE_URL}/notifications/createNotification`,
          {
            notificationdata,
            description,
            otp,
            accepted,
            read,
            date,
          },
        );
        if (res.data.success) {
          set((state) => ({
            notifications: [...state.notifications, res.data.data],
          }));
        }
      } catch (error) {
        console.error("failed to create", error);
      }
    },
    setApplicantStatus: (applicantId, status) => {
      set((state) => ({
        statusMap: {
          ...state.statusMap,
          [applicantId]: status,
        },
      }));
    },
    getNotifications: async () => {
      const res = await fetch(`${BASE_URL}/notifications/getnotifications`);
      const data = await res.json();
      if (Array.isArray(data.data)) {
        set({ allnotifications: data.data });
      } else {
        console.error("Expected an array , but got:", data.data);
        set({ allnotifications: [] });
      }
    },
    notificationUpdate: async (id, read) => {
      try {
        const res = await fetch(`${BASE_URL}/notifications/${id}/read`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ read }),
        });

        const data = await res.json();

        if (!data.success) {
          console.error("Update failed:", data.message);
          return { success: false, message: data.message };
        }

        set((state) => ({
          allnotifications: state.allnotifications.map((notif) =>
            notif._id === id ? { ...notif, read: true } : notif,
          ),
        }));

        return { success: true };
      } catch (error) {
        console.error("Request error:", error);
        return { success: false, message: "Network error" };
      }
    },
    attendanceUpdate: async (id, attendance) => {
      try {
        const res = await fetch(`${BASE_URL}/notifications/${id}/attendance`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ attendance }),
        });

        const data = await res.json();

        if (!data.success) {
          console.error("Update failed:", data.message);
          return { success: false, message: data.message };
        }

        set((state) => ({
          allnotifications: state.allnotifications.map((notif) =>
            notif._id === id ? { ...notif, read: true } : notif,
          ),
        }));

        return { success: true };
      } catch (error) {
        console.error("Request error:", error);
        return { success: false, message: "Network error" };
      }
    },
    reportUpdate: async (id, report) => {
      try {
        const res = await fetch(`${BASE_URL}/notifications/${id}/report`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ report }),
        });

        const data = await res.json();

        if (!data.success) {
          console.error("Update failed:", data.message);
          return { success: false, message: data.message };
        }

        set((state) => ({
          allnotifications: state.allnotifications.map((notif) =>
            notif._id === id ? { ...notif, report: true } : notif,
          ),
        }));

        return { success: true };
      } catch (error) {
        console.error("Request error:", error);
        return { success: false, message: "Network error" };
      }
    },
  })),
);
export const useConfirmation = create(
  persist((set) => ({
    confirmation: [],
    allconfirmations: [],
    loading: false,
    error: null,
    setconfirmation: (confirmation) => set({ confirmation }),
    addConfirmation: async (notificationdata, confirms) => {
      try {
        const res = await axios.post(`${BASE_URL}/confirmation/decision`, {
          notificationdata,
          confirms,
        });
        if (res.data.succes) {
          set((state) => ({
            confirmation: [...state.confirmation, res.data.data],
          }));
        }
      } catch (error) {
        console.error("failed", error);
      }
    },
    getConfirms: async () => {
      const res = await fetch(`${BASE_URL}/confirmation/allConfirmation`);
      const data = await res.json();
      if (Array.isArray(data.data)) {
        set({ allconfirmations: data.data });
      } else {
        console.error("Expected an array , but got:", data.data);
        set({ allconfirmations: [] });
      }
    },
    updateConfirmation: async (id, updates) => {
      set({ loading: true, error: null });
      try {
        const response = await axios.patch(
          `${BASE_URL}/confirmation/${id}/update`,
          updates,
        );
        const updated = response.data.data;

        set((state) => ({
          confirmation: state.confirmation
            .map((item) => (item._id === id ? updated : item))
            .filter((item) => !item.hidden), // <- removes hidden items from state
          loading: false,
        }));
      } catch (err) {
        set({
          error: err.response?.data?.error || "Failed to update confirmation",
          loading: false,
        });
      }
    },
  })),
);
export const useAttendance = create(
  persist((set) => ({
    newattendance: [],
    allAttendance: [],
    attendanceFromId: null,
    isLoading: false,
    error: null,

    setattendance: (newattendance) => set({ newattendance }),
    addAttendance: async (attendanceData, attendance) => {
      try {
        const res = await axios.post(`${BASE_URL}/attendance/create`, {
          attendanceData,
          attendance,
        });
        if (res.data.success) {
          set((state) => ({
            newattendance: [...state.newattendance.res.data.data],
          }));
        }
      } catch (error) {
        console.error("failed", error);
      }
    },
    notificationPaymentStatus: async (id, payment) => {
      set({ isLoading: true, error: null });

      try {
        const res = await axios.put(`${BASE_URL}/attendance/${id}/payment`, {
          payment,
        });

        set((state) => ({
          isLoading: false,
          allAttendance: state.allAttendance.map((att) =>
            att._id === id ? res.data.data : att,
          ),
        }));
      } catch (error) {
        set({
          isLoading: false,
          error: error.response?.data?.error || "Something went wrong",
        });
      }
    },

    getAttendance: async () => {
      const res = await fetch(`${BASE_URL}/attendance/allAttendance`);
      const data = await res.json();
      if (Array.isArray(data.data)) {
        set({ allAttendance: data.data });
      } else {
        console.error("Expected an array , but got:", data.data);
        set({ allAttendance: [] });
      }
    },
    fetchattendancebyId: async (id) => {
      set({ isLoading: true, error: null });

      try {
        const res = await axios.get(`${BASE_URL}/attendance/${id}`);
        if (res.data.success) {
          set({ attendanceFromId: res.data.data, isLoading: false });
        } else {
          set({ error: res.data.message, isLoading: false });
        }
      } catch (error) {
        console.error("Failed to fetch attendance by ID:", error);
        set({ error: error.message, isLoading: false });
      }
    },
  })),
);
export const usePayment = create((set) => ({
  clientSecret: null,
  paymentId: null,
  payments: [],
  stripeData: null,
  loading: false,
  error: null,
  createPayment: async ({ user, job, nurse, amount, currency = "inr" }) => {
    const state = usePayment.getState();

    // Prevent duplicate or invalid calls
    if (state.loading || state.clientSecret) {
      console.warn("Payment already in progress or exists.");
      return null; // Return null explicitly here
    }

    if (!user || !job || !nurse || !amount) {
      console.warn("Missing required payment data. Aborting.");
      set({ error: "Missing required payment data" });
      return null; // Return null explicitly here
    }

    set({ loading: true, error: null });

    try {
      const res = await axios.post(`${BASE_URL}/payment/create`, {
        user,
        job,
        nurse,
        amount,
        currency,
      });

      const { clientSecret, paymentId } = res.data;
      set({ clientSecret, paymentId, loading: false });
      return clientSecret; // Return clientSecret here
    } catch (err) {
      console.error("Create payment error:", err);
      set({
        error: err.response?.data?.error || "Failed to create payment",
        loading: false,
      });
      return null; // Return null on error
    }
  },

  updatePaymentStatus: async ({ paymentId, status }) => {
    try {
      await axios.put(`${BASE_URL}/payment/update-status/${paymentId}`, {
        status,
      });
    } catch (err) {
      console.error("Update payment status error:", err);
    }
  },
  fetchStripeDetails: async () => {
    set({ loading: true, error: null });

    try {
      const res = await fetch(`${BASE_URL}/payment/details`); // update if hosted
      const data = await res.json();

      if (data.success) {
        set({
          stripeData: {
            balance: data.balance,
            charges: data.charges.data,
            balanceTransactions: data.balanceTransactions.data,
            payouts: data.payouts.data,
            paymentIntents: data.paymentIntents.data,
          },
          loading: false,
          error: null,
        });
      } else {
        set({
          error: data.error || "Failed to fetch Stripe data",
          loading: false,
        });
      }
    } catch (err) {
      set({ error: err.message || "Server error", loading: false });
    }
  },
  getpaymentHistory: async () => {
    const res = await fetch(`${BASE_URL}/payment/paymentHistory`);
    const data = await res.json();
    if (Array.isArray(data.data)) {
      set({ payments: data.data });
    } else {
      console.error("Expected an array , but got:", data.data);
    }
  },
  resetPayment: () => {
    set({ clientSecret: null, paymentId: null, loading: false, error: null });
    set({ payments: [] });
  },
}));
export const useNursePayment = create((set) => ({
  onboardingUrl: null,
  loading: false,
  error: null,
  clientSecret: null,
  accountInfo: null,
  fineClientSecret: null,
  fineStatus: null, // 'pending' | 'success' | 'error'
  fineError: null,
  fetchStripeAccountInfo: async (nurseId) => {
    set({ loading: true, error: null });
    try {
      const res = await axios.get(`${BASE_URL}/nursePay/account/${nurseId}`);
      set({ accountInfo: res.data, loading: false });
    } catch (err) {
      set({
        error: "No Stripe account found",
        loading: false,
        accountInfo: null,
      });
    }
  },
  getStripeLoginLink: async (nurseId) => {
    try {
      const res = await axios.get(
        `${BASE_URL}/nursePay/account/${nurseId}/login-link`,
      );
      return res.data.url;
    } catch (err) {
      console.error("Login link error:", err);
      return null;
    }
  },

  createStripeAccount: async (nurseId) => {
    set({ loading: true, error: null, onboardingUrl: null });

    try {
      const response = await axios.post(`${BASE_URL}/nursePay/create-account`, {
        nurseId,
      });

      const { onboardingUrl } = response.data;
      set({ onboardingUrl, loading: false });
      return onboardingUrl; // so component can redirect
    } catch (err) {
      set({
        error: err.response?.data?.error || "Failed to create Stripe account",
        loading: false,
      });
      return null;
    }
  },
  createPaymentIntent: async (amount = 50000) => {
    set({ loading: true, error: null });

    try {
      const response = await axios.post(
        `${BASE_URL}/nursePay/create-payment-intent`,
        {
          amount,
        },
      );

      set({ clientSecret: response.data.clientSecret, loading: false });
    } catch (err) {
      set({
        error: err.response?.data?.error || "Payment error",
        loading: false,
      });
    }
  },

  resetNursePaymentState: () => {
    set({
      onboardingUrl: null,
      loading: false,
      error: null,
      fineClientSecret: null,
      fineStatus: null,
      fineError: null,
    });
  },
}));
export const useCertificate = create((set) => ({
  certificateData: [],
  certificate: "",
  allrequests: [],
  loading: false,
  error: null,
  setCertificate: (certif) => set({ certificate: certif }),
  createRequest: async (create) => {
    const { nurse, email, optionaldata } = create;
    if (!nurse || !email) {
      return { success: false, message: "Please fill all fields" };
    }
    try {
      const res = await axios.post(`${BASE_URL}/certificate/request`, {
        nurse,
        email,
        optionaldata,
      });
      if (res.data.success) {
        set((state) => ({
          certificateData: [...state.certificateData, res.data.data],
        }));
        return { success: true, data: res.data.data };
      }
      return { success: false, message: res.data.message || "Unknown error" };
    } catch (error) {
      console.error("failed to create", error);
      return { success: false, message: error.message || "Server error" };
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

      const res = await axios.put(
        `${BASE_URL}/certificate/update/${id}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );

      if (res.data.success) {
        set((state) => ({
          certificateData: state.certificateData.map((cert) =>
            cert._id === id ? res.data.data : cert,
          ),
          loading: false,
        }));
        return { success: true, data: res.data.data };
      } else {
        set({ loading: false, error: res.data.message });
        return { success: false, message: res.data.message };
      }
    } catch (error) {
      set({ loading: false, error: error.message });
      return { success: false, message: error.message };
    }
  },
  fetchallRequest: async () => {
    try {
      const res = await axios.get(`${BASE_URL}/certificate/allRequests`);
      set({ allrequests: res.data });
    } catch (error) {
      return { success: false, message: error.message };
    }
  },
}));
export const useReview = create((set) => ({
  allreviews: [],
  reviewData: [],
  setReview: (rev) => set({ review: rev }),
  createReview: async (create) => {
    const { userId, nurseId, rating, review } = create;
    if (!nurseId || !userId || !rating) {
      return { success: false, message: "Please fill all fields" };
    }
    try {
      const res = await axios.post(`${BASE_URL}/ratings/create`, {
        user: userId,
        nurse: nurseId,
        rating,
        review,
      });
      if (res.data.success) {
        set((state) => ({
          reviewData: [...state.reviewData, res.data.data],
        }));
        return { success: true, data: res.data.data };
      }
    } catch (error) {
      console.error("failed to create", error);
      return { success: false, message: error.message || "Server error" };
    }
  },
  fetchallReviews: async () => {
    try {
      const res = await axios.get(`${BASE_URL}/ratings/getreviews`);
      set({ allreviews: res.data });
    } catch (error) {
      return { success: false, message: error.message };
    }
  },
}));
export const usePhoneValidation = create((set) => ({
  phoneStatus: null, // Result from NumVerify API
  loading: false,
  error: null,

  validatePhone: async (phone) => {
    set({ loading: true, error: null, phoneStatus: null });

    try {
      const res = await axios.get(`${BASE_URL}/verif/validate-phone`, {
        params: { phone },
      });
      set({ phoneStatus: res.data, loading: false });
    } catch (err) {
      set({ error: err.message || "Failed to validate", loading: false });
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

  sendCode: async (email) => {
    set({ loading: true, error: null });
    try {
      const res = await axios.post(`${BASE_URL}/mail/send-code`, {
        email,
      });
      if (res.data.success) {
        set({ isCodeSent: true, email });
      } else {
        set({ error: res.data.message });
      }
    } catch (err) {
      set({ error: err.message });
    } finally {
      set({ loading: false });
    }
  },

  verifyCode: async (email, code) => {
    set({ loading: true, error: null });
    try {
      const res = await axios.post(`${BASE_URL}/mail/verify-code`, {
        email,
        code,
      });
      if (res.data.success) {
        set({ isVerified: true });
      } else {
        set({ error: res.data.message });
      }
      return res.data;
    } catch (err) {
      set({ error: err.message });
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
export const useComplaint = create((set) => ({
  allComplaints: [],
  complaintData: [],
  setComplaintData: (data) => set({ complaintData: data }),
  createComplaint: async ({
    complaint,
    nurseId = null,
    userId = null,
    images = [],
  }) => {
    if (!complaint || (!nurseId && !userId)) {
      return { success: false, message: "Please fill all required fields." };
    }

    try {
      const formData = new FormData();
      formData.append("complaint", complaint);

      if (nurseId) {
        formData.append("nurse", nurseId);
      } else if (userId) {
        formData.append("user", userId);
      }

      images.forEach((file) => formData.append("images", file));

      const res = await axios.post(`${BASE_URL}/complaint/create`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      if (res.status === 201) {
        set((state) => ({
          complaintData: [...state.complaintData, res.data.data],
        }));
        return { success: true, data: res.data.data };
      }
    } catch (error) {
      console.error("Complaint creation failed:", error);
      return {
        success: false,
        message: error.response?.data?.message || "Server error",
      };
    }
  },

  fetchAllComplaints: async () => {
    try {
      const res = await axios.get(`${BASE_URL}/complaint/all`);
      if (res.data.success) {
        set({ allComplaints: res.data.data });
      }
    } catch (err) {
      console.error("Failed to fetch complaints", err);
    }
  },
  complaintRead: async (id, read) => {
    try {
      const res = await axios.put(`${BASE_URL}/complaint/${id}/read`, { read });

      const data = res.data; // ✅ Axios automatically parses the JSON

      if (!data.success) {
        console.error("Update failed:", data.message);
        return { success: false, message: data.message };
      }

      set((state) => ({
        allComplaints: state.allComplaints.map((comp) =>
          comp._id === id ? { ...comp, read: true } : comp,
        ),
      }));

      return { success: true };
    } catch (error) {
      console.error("Request error:", error);
      return { success: false, message: "Network error" };
    }
  },
}));
