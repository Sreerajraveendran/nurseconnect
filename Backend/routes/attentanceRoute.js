import express from "express";
import attendanceModel from "../models/attendanceSchema.js";
import mongoose from "mongoose";
const attendanceRoute = express.Router();

attendanceRoute.post("/create", async (req, res) => {
  try {
    const { attendanceData, attendance } = req.body;
    if (!attendanceData) {
      return res.status(400).json({ error: "notificationdata is required" });
    }
    const newAttendance = new attendanceModel({
      attendanceData,
      attendance,
    });
    await newAttendance.save();
    res.status(200).json(newAttendance);
  } catch (error) {
    console.error("Error creating attendance:", error);
    res.status(500).json({ error: "Server error" });
  }
});
attendanceRoute.put("/:id/payment", async (req, res) => {
  try {
    const { id } = req.params;
    const { payment } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid id" });
    }
    const updated = await attendanceModel.findByIdAndUpdate(
      id,
      { payment },
      { new: true }
    );
    res
      .status(200)
      .json({ success: true, message: "payment updated", data: updated });
  } catch (error) {
    console.error(error);
  }
});
attendanceRoute.get("/allAttendance", async (req, res) => {
  try {
    const notifications = await attendanceModel.find({}).populate({
      path: "attendanceData", // Step 1: populate the notificationSchema
      populate: {
        path: "notificationdata", // Step 2: populate the AppliedData inside it
        populate: [
          { path: "job", populate: { path: "user" } }, // deeply populate job → user
          { path: "nurse" },
        ],
      },
    });

    res.status(200).json({ success: true, data: notifications }); // fixed typo: "succes"
  } catch (error) {
    console.error(error);
    res.status(400).json({ success: false, message: "error" });
  }
});
attendanceRoute.get("/:id", async (req, res) => {
  const { id } = req.params;

  // Optional: Validate MongoDB ObjectId
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: "Invalid ID" });
  }

  try {
    const attendance = await attendanceModel.findById(id).populate({
      path: "attendanceData",
      populate: {
        path: "notificationdata",
        populate: [
          { path: "job", populate: { path: "user" } },
          { path: "nurse" },
        ],
      },
    });

    if (!attendance) {
      return res
        .status(404)
        .json({ success: false, message: "Attendance not found" });
    }

    res.status(200).json({ success: true, data: attendance });
  } catch (error) {
    console.error("Error fetching attendance by ID:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

export default attendanceRoute;
