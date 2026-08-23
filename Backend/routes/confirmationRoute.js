import express from "express";
import ConfirmationModel from "../models/ConfirmationSchema.js";
import mongoose from "mongoose";

const confirmationRoute = express.Router();

confirmationRoute.post("/decision", async (req, res) => {
  try {
    const { notificationdata, confirms } = req.body;
    if (!notificationdata) {
      return res.status(400).json({ error: "notificationdata is required" });
    }
    const newConfirmation = new ConfirmationModel({
      notificationdata,
      confirms,
    });
    await newConfirmation.save();
    res.status(200).json(newConfirmation);
  } catch (error) {
    console.error("Error creating confirmation:", error);
    res.status(500).json({ error: "Server error" });
  }
});
confirmationRoute.get("/allConfirmation", async (req, res) => {
  try {
    const confirmationData = await ConfirmationModel.find({}).populate({
      path: "notificationdata",
      populate: [
        { path: "job", populate: [{ path: "user" }] },
        { path: "nurse" },
      ],
    });
    res.status(200).json({ succes: true, data: confirmationData });
  } catch (error) {
    res.status(400).json({ success: false, message: "error" });
  }
});
confirmationRoute.patch("/:id/update", async (req, res) => {
  try {
    const { id } = req.params;
    const { confirms, hidden } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.error("Invalid ID:", id);
      return res.status(400).json({ error: "Invalid notification ID" });
    }
    const updated = await ConfirmationModel.findByIdAndUpdate(
      id,
      { confirms, hidden },
      { new: true }
    );
    if (!updated) {
      res.status(400).json({ error: "update failed" });
    }
    res.status(200).json({ success: true, date: updated });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
});
export default confirmationRoute;
