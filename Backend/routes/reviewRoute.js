import express from "express";
import reviewModel from "../models/reviewSchema.js";
const reviewRoute = express.Router();
reviewRoute.post("/create", async (req, res) => {
  const { user, nurse, rating, review } = req.body;
  if (!user || !nurse || !rating) {
    return res
      .status(400)
      .json({ success: false, message: "please provide all fields" });
  }
  const rate = {
    user,
    nurse,
    rating,
    review,
  };
  const newRate = reviewModel(rate);
  try {
    await newRate.save();
    res.status(200).json({ success: true, data: newRate });
  } catch (error) {
    console.error("Error", error.message);
    res.status(400).json({ status: false, message: "server error" });
  }
});
reviewRoute.get("/getreviews", async (req, res) => {
  try {
    const allreviews = await reviewModel
      .find({})
      .populate("user")
      .populate("nurse");
    if (!allreviews) {
      res.status(404).json({ message: "no data found" });
    }
    res.status(200).json({ total: allreviews });
  } catch (error) {
    res.status(500).json({ message: "Error fetching reviews" });
  }
});
export default reviewRoute;
