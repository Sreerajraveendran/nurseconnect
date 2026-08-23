import { create } from "zustand";
import api, { toFailure } from "../api/client.js";

export const usejobdetails = create((set) => ({
  jobs: [],
  jobFromId: null,
  isLoading: false,
  error: null,

  setjobs: (jobs) => set({ jobs }),

  createjob: async (jobData) => {
    const { title, description, category, location, level, salary, coordinates } =
      jobData;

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

    try {
      // `user` is ignored by the API - the owner comes from the auth token.
      const { data } = await api.post("/job/add", jobData);
      set((state) => ({ jobs: [...state.jobs, data.data] }));
      return { success: true, message: "Job created successfully" };
    } catch (error) {
      return toFailure(error, "Failed to create job");
    }
  },

  fetchjobs: async () => {
    try {
      const { data } = await api.get("/job/alljobs");
      set({ jobs: Array.isArray(data.data) ? data.data : [] });
    } catch (error) {
      set({ jobs: [] });
      return toFailure(error);
    }
  },

  fetchjobByid: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await api.get(`/job/job/${id}`);
      set({ jobFromId: data.data, isLoading: false, error: null });
    } catch (error) {
      set({ error: error.message, isLoading: false, jobFromId: null });
      return toFailure(error);
    }
  },

  blockjob: async (id, blocked) => {
    try {
      await api.put(`/job/block/${id}`, { blocked });

      set((state) => ({
        jobs: state.jobs.map((job) => (job._id === id ? { ...job, blocked } : job)),
        jobFromId:
          state.jobFromId?._id === id
            ? { ...state.jobFromId, blocked }
            : state.jobFromId,
      }));

      return { success: true, message: "Block status updated successfully" };
    } catch (error) {
      return toFailure(error, "Block update failed");
    }
  },

  jobvisiblity: async (id, hidden) => {
    try {
      const { data } = await api.patch(`/job/${id}/hide`, { hidden });

      set((state) => ({
        jobs: state.jobs.map((job) =>
          job._id === id ? { ...job, hidden: data.data.hidden } : job,
        ),
      }));

      return { success: true, message: "Visibility updated" };
    } catch (error) {
      return toFailure(error, "Visibility update failed");
    }
  },
}));

export default usejobdetails;
