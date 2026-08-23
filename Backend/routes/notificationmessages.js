import express from "express";
import NotificationModel from "../models/notificationSchema.js";
import mongoose from "mongoose";
const NotificationRouter = express.Router();
NotificationRouter.post("/createNotification", async (req, res) => {
  const { notificationdata, description, otp, accepted, read, date } = req.body;
  if (!notificationdata || !description || !otp || !date) {
    return res
      .status(400)
      .json({ success: false, message: "please provide description" });
  }
  const notify = { notificationdata, description, otp, accepted, read, date };
  const newNotification = new NotificationModel(notify);
  try {
    await newNotification.save();
    res.status(200).json({ success: true, data: newNotification });
  } catch (error) {
    console.error("Error", error.message);
    res.status(500).json({ status: false, message: "server error" });
  }
});
NotificationRouter.get("/getnotifications", async (req, res) => {
  try {
    const notifications = await NotificationModel.find({}).populate({
      path: "notificationdata",
      populate: [
        { path: "job", populate: [{ path: "user" }] },
        { path: "nurse" },
      ],
    });
    res.status(200).json({ succes: true, data: notifications });
  } catch (error) {
    res.status(400).json({ status: false, message: "error" });
  }
});
NotificationRouter.patch("/:id/read", async (req, res) => {
  try {
    const { id } = req.params;
    const { read } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid id" });
    }
    const updated = await NotificationModel.findByIdAndUpdate(
      id,
      { read },
      { new: true }
    );
    res
      .status(200)
      .json({ success: true, message: "read updated", data: updated });
  } catch (error) {
    console.error(error);
  }
});
NotificationRouter.put("/:id/attendance", async (req, res) => {
  try {
    const { id } = req.params;
    const { attendance } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid id" });
    }
    const updated = await NotificationModel.findByIdAndUpdate(
      id,
      { attendance },
      { new: true }
    );
    res
      .status(200)
      .json({ success: true, message: "read updated", data: updated });
  } catch (error) {
    console.error(error);
  }
});
NotificationRouter.put("/:id/report", async (req, res) => {
  try {
    const { id } = req.params;
    const { report } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid id" });
    }
    const updated = await NotificationModel.findByIdAndUpdate(
      id,
      { report },
      { new: true }
    );
    res
      .status(200)
      .json({ success: true, message: "report updated", data: updated });
  } catch (error) {
    console.error(error);
  }
});
export default NotificationRouter;
