import express from "express";
import multer from "multer";
import nurseModel from "../models/NurseShema.js";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import path from "path";

const RegNurse = express.Router();
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname); // get extension (e.g. '.pdf')
    const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1e9) + ext;
    cb(null, uniqueName);
  },
});

const upload = multer({ storage });
RegNurse.post("/register", async (req, res) => {
  const { name, email, phone, password } = req.body;
  if (!name || !email || !password || !phone) {
    return res
      .status(400)
      .json({ success: false, message: "please provide all fields" });
  }
  try {
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const nurse = {
      name,
      email,
      password: hashedPassword,
      phone,
    };
    const newNurse = nurseModel(nurse);

    await newNurse.save();
    res.status(200).json({ success: true, data: newNurse });
  } catch (error) {
    console.error("Error", error.message);
    res.status(400).json({ status: false, message: "server error" });
  }
});
RegNurse.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res
      .status(400)
      .json({ success: false, message: "please fill all fields" });
  }
  try {
    const nurse = await nurseModel.findOne({ email });
    if (!nurse) {
      return res
        .status(400)
        .json({ success: false, message: "User not found" });
    }
    if (nurse.blocked) {
      return res.status(403).json({
        success: false,
        message: "User is blocked. Please contact support.",
      });
    }

    const isPasswordCorrect = await bcrypt.compare(password, nurse.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({
        success: false,
        message: "invalid password",
      });
    }
    res.status(200).json({
      success: true,
      message: "login succes",
      data: nurse,
    });
  } catch (error) {
    console.error("Login error", error.message);
    res.status(500).json({ success: false, message: "server error" });
  }
});
RegNurse.put(
  "/update/:id",
  upload.fields([
    { name: "image" },
    { name: "HScertificate" },
    { name: "Nursingcertificate" },
    { name: "SSLCcertificate" },
    { name: "experienceCertificate" },
  ]),
  async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;
    const image = req.files["image"] ? req.files["image"][0] : null;
    const ssLcCertificate = req.files["SSLCcertificate"]
      ? req.files["SSLCcertificate"][0]
      : null;
    const hsCertificate = req.files["HScertificate"]
      ? req.files["HScertificate"][0]
      : null;
    const nursingCertificate = req.files["Nursingcertificate"]
      ? req.files["Nursingcertificate"][0]
      : null;
    const experienceCertificate = req.files["experienceCertificate"]
      ? req.files["experienceCertificate"][0]
      : null;
    if (image) updateData.image = image.filename;
    if (ssLcCertificate) updateData.SSLCcertificate = ssLcCertificate.filename;
    if (hsCertificate) updateData.HScertificate = hsCertificate.filename;

    if (nursingCertificate)
      updateData.Nursingcertificate = nursingCertificate.filename;
    if (experienceCertificate)
      updateData.experienceCertificate = experienceCertificate.filename;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid ID format" });
    }
    try {
      const updatedNurse = await nurseModel.findByIdAndUpdate(id, updateData, {
        new: true,
      });

      if (!updatedNurse) {
        return res.status(404).json({ message: "Nurse not found" });
      }

      res.status(200).json({ status: true, message: updatedNurse });
    } catch (error) {
      res.status(500).json({ message: "Update failed", error: error.message });
    }
  }
);
RegNurse.put("/verify/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { verified } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.error("Invalid ID:", id);
      return res.status(400).json({ error: "Invalid notification ID" });
    }
    const updated = await nurseModel.findByIdAndUpdate(
      id,
      { verified },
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
RegNurse.put("/block/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { blocked } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.error("Invalid ID:", id);
      return res.status(400).json({ error: "Invalid notification ID" });
    }
    const updated = await nurseModel.findByIdAndUpdate(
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
RegNurse.put("/agreement/:id", async (req, res) => {
  try {
    console.log("Request body:", req.body); // ✅ Check what's sent

    const { id } = req.params;
    const { agreement } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.error("Invalid ID:", id);
      return res.status(400).json({ error: "Invalid notification ID" });
    }
    const updateagreement = await nurseModel.findByIdAndUpdate(
      id,
      { agreement },
      { new: true }
    );
    if (!updateagreement) {
      return res.status(400).json({ error: "Update failed" });
    }
    res.status(200).json({ success: true, data: updateagreement });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
});
RegNurse.get("/allnurse", async (req, res) => {
  try {
    const totalNurse = await nurseModel.countDocuments();
    if (!totalNurse) {
      res.status(404).json({ message: "no data found" });
    }
    res.status(200).json({ total: totalNurse });
  } catch (error) {
    res.status(500).json({ message: "Error fetching nurse data" });
  }
});
RegNurse.get("/fetchnurses", async (req, res) => {
  try {
    const nurses = await nurseModel.find({});
    res.status(200).json(nurses);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error fetching nurse data" });
  }
});
RegNurse.get("/:id", async (req, res) => {
  try {
    const nurse = await nurseModel.findById(req.params.id); // Fetch nurse using their ID from the database

    if (!nurse) {
      return res.status(404).json({ message: "Nurse not found" });
    }

    res.status(200).json(nurse); // Send nurse data back as a response
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching nurse data" });
  }
});

export default RegNurse;
