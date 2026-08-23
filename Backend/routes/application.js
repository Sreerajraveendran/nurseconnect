import express from "express";
import application from "../models/appliedData.js";
import mongoose from "mongoose";
const router = express.Router();
router.post("/application", async (req, res) => {
  try {
    const { nurseId, jobId } = req.body;
    if (!nurseId || !jobId) {
      return res.status(400).json({ error: "Missing nurseId or jobId" });
    }

    const Application = new application({
      nurse: nurseId,
      job: jobId,
    });
    await Application.save();
    await Application.populate("nurse job");

    res.status(201).json(Application);
  } catch (error) {
    console.error("Error saving application:", error);
    res.status(500).json({ error: "Server error" });
  }
});
router.get("/allapplications", async (req, res) => {
  try {
    const applicationData = await application
      .find({})
      .populate("nurse")
      .populate("job");
    res.status(200).json({ success: true, data: applicationData });
  } catch (error) {
    res.status(400).json({ success: false, message: "error" });
  }
});
router.get("/application-counts", async (req, res) => {
  try {
    const data = await application.aggregate([
      {
        $group: {
          _id: "$job",
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: "addjobs",
          localField: "_id",
          foreignField: "_id",
          as: "jobDetails",
        },
      },
      {
        $unwind: "$jobDetails",
      },
      {
        $project: {
          _id: 0,
          jobId: "$_id",
          jobTitle: "$jobDetails.title",
          location: "$jobDetails.location",
          count: 1,
          user: "$jobDetails.user",
          jobdate: "$jobDetails.date",
          date: {
            $dateToString: {
              format: "%d-%m-%Y",
              date: "$jobDetails.updatedAt",
            },
          },
        },
      },
    ]);
    res.json(data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error getting application counts" });
  }
});
router.patch("/:id/accepted", async (req, res) => {
  try {
    const { id } = req.params;
    const { accepted } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.error("Invalid ID:", id);
      return res.status(400).json({ error: "Invalid notification ID" });
    }

    const updated = await application.findByIdAndUpdate(
      id,
      { accepted },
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
router.patch("/:id/disabled", async (req, res) => {
  try {
    const { id } = req.params;
    const { disabled } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.error("Invalid ID:", id);
      return res.status(400).json({ error: "Invalid notification ID" });
    }

    const updated = await application.findByIdAndUpdate(
      id,
      { disabled },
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

export default router;
