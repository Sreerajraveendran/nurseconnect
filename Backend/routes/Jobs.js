import express from "express";
import jobModel from "../models/jobSchema.js";
import mongoose from "mongoose";
const jobDetails = express.Router();
jobDetails.get("/alljobs", async (req, res) => {
  try {
    const job = await jobModel.find({}).populate("user");
    res.status(200).json({ success: true, data: job });
  } catch (error) {
    res.status(400).json({ success: false, message: "error" });
  }
});
jobDetails.post("/add", async (req, res) => {
  const jobdata = req.body;
  const {
    title,
    description,
    category,
    location,
    level,
    salary,
    coordinates,
    user,
  } = req.body;
  if (
    !title ||
    !description ||
    !category ||
    !location ||
    !level ||
    !salary ||
    !coordinates
  ) {
    return res
      .status(400)
      .json({ success: false, message: "please provide all fields" });
  }

  const newJobdata = new jobModel(jobdata);
  try {
    await newJobdata.save();
    res.status(200).json({ success: true, data: newJobdata });
  } catch (error) {
    console.error("Error", error.message);
    res.status(500).json({ status: false, message: "server error" });
  }
});
jobDetails.put("/block/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { blocked } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.error("Invalid ID:", id);
      return res.status(400).json({ error: "Invalid notification ID" });
    }
    const updated = await jobModel.findByIdAndUpdate(
      id,
      { blocked },
      { new: true }
    );
    if (!updated) {
      return res.status(400).json({ error: "Update failed" });
    }
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
});
jobDetails.get("/job/:id", async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: "Invalid job ID" });
  }
  try {
    const job = await jobModel.findById(req.params.id).populate("user");

    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found" });
    }

    res.status(200).json({ success: true, data: job });
  } catch (error) {
    console.error("Error fetching job by ID:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});
jobDetails.patch("/:id/hide", async (req, res) => {
  try {
    const { id } = req.params;
    const { hidden } = req.body;
    console.log("Job ID:", id);
    console.log("Hidden:", hidden);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid job ID" });
    }
    const updatedJob = await jobModel.findByIdAndUpdate(
      id,
      { hidden },
      { new: true }
    );
    if (!updatedJob) {
      return res.status(404).json({ error: "Job not found" });
    }
    res.status(200).json({
      success: true,
      message: "Job visibility updated",
      data: updatedJob,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to update visibility" });
  }
});

export default jobDetails;
