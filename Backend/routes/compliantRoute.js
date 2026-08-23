import express from "express";
import complaintModel from "../models/complaintSchema.js";
const complaintRoute = express.Router();
import multer from "multer";
import mongoose from "mongoose";
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/"); // make sure this folder exists
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + "-" + file.originalname);
  },
});
const upload = multer({ storage });
complaintRoute.post("/create", upload.array("images", 5), async (req, res) => {
  try {
    const { complaint, nurse, user } = req.body;

    if (!complaint || (!nurse && !user)) {
      return res.status(400).json({
        success: false,
        message: "Complaint and either nurse or user ID are required",
      });
    }

    const imagePaths = req.files?.map((file) => file.path) || [];

    const newComplaint = new complaintModel({
      complaint,
      nurse: nurse || null,
      user: user || null,
      images: imagePaths,
    });

    await newComplaint.save();

    res.status(201).json({
      success: true,
      message: "Complaint submitted successfully",
      data: newComplaint,
    });
  } catch (error) {
    console.error("Error creating complaint:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// GET all complaints (with nurse populated)
complaintRoute.get("/all", async (req, res) => {
  try {
    const complaints = await complaintModel
      .find()
      .populate("nurse")
      .populate("user")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: complaints });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch complaints" });
  }
});
complaintRoute.put("/:id/read", async (req, res) => {
  try {
    const { id } = req.params;
    const { read } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid id" });
    }

    const updated = await complaintModel.findByIdAndUpdate(
      id,
      { read },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: "Complaint not found" });
    }

    res
      .status(200)
      .json({ success: true, message: "Read status updated", data: updated });
  } catch (error) {
    console.error("Server error:", error);
    res
      .status(500)
      .json({ success: false, error: "Server error while updating complaint" });
  }
});

export default complaintRoute;
