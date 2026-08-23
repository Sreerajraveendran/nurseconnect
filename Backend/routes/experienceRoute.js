import express from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import certificateModel from "../models/ExperienceSchema.js";

const ExperienceRoute = express.Router();
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    // To keep original extension
    const ext = file.originalname.split(".").pop();
    cb(null, file.fieldname + "-" + Date.now() + "." + ext);
  },
});
const upload = multer({ storage });
ExperienceRoute.post("/request", async (req, res) => {
  const { nurse, email, optionaldata } = req.body;
  if (!nurse || !email) {
    return res
      .status(400)
      .json({ success: false, message: "please provide all fields" });
  }
  const experience = { nurse, email, optionaldata };
  const newExp = certificateModel(experience);
  try {
    await newExp.save();
    res.status(200).json({ success: true, data: newExp });
  } catch (error) {
    console.error("Error", error.message);
    res.status(400).json({ status: false, message: "server error" });
  }
});
ExperienceRoute.put(
  "/update/:id",
  upload.single("certificate"),
  async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;

    // Check if file uploaded and set certificate filename
    if (req.file) {
      updateData.certificate = req.file.filename;
    }

    // Validate MongoDB ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid ID format" });
    }

    try {
      const updatedCert = await certificateModel.findByIdAndUpdate(
        id,
        updateData,
        {
          new: true,
        }
      );

      if (!updatedCert) {
        return res
          .status(404)
          .json({ success: false, message: "Certificate not found" });
      }

      res.status(200).json({
        success: true,
        message: "Certificate updated successfully",
        data: updatedCert,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Update failed",
        error: error.message,
      });
    }
  }
);
ExperienceRoute.get("/allRequests", async (req, res) => {
  try {
    const totalRequest = await certificateModel.find({}).populate("nurse");
    res.status(200).json(totalRequest);
  } catch (error) {
    res.status(500).json({ message: "Error fetching nurse data" });
  }
});
export default ExperienceRoute;
