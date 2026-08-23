import express from "express";
import multer from "multer";
import userModel from "../models/LoiginSchema.js";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
const upload = multer({ dest: "uploads/" });
const RegUser = express.Router();
RegUser.post("/register", upload.single("image"), async (req, res) => {
  const { name, number, email, password, phone, location, address, role } =
    req.body;

  if (!name || !email || !password || !req.file) {
    return res
      .status(400)
      .json({ success: false, message: "please provide all fields" });
  }

  try {
    // Hash the password before saving
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const imagePath = `/uploads/${req.file.filename.replace(/\\/g, "/")}`;

    const recruiter = {
      name,
      number,
      email,
      password: hashedPassword, // save hashed password here
      image: imagePath,
      phone,
      location,
      address,
      role,
    };

    const newUser = userModel(recruiter);
    await newUser.save();

    res.status(200).json({ success: true, data: newUser });
  } catch (error) {
    console.error("Error", error.message);
    res.status(500).json({ status: false, message: "server error" });
  }
});
RegUser.put("/update/:id", upload.single("image"), async (req, res) => {
  const { name, number, email, password, phone, location, address } = req.body;
  const { id } = req.params;

  try {
    // Construct the updated fields object
    const updateData = {
      ...(name && { name }),
      ...(email && { email }),
      ...(number && { number }),
      ...(location && { location }),
      ...(address && { address }),
    };

    // If a new image is uploaded, update the image path
    if (req.file) {
      const imagePath = `/uploads/${req.file.filename.replace(/\\/g, "/")}`;
      updateData.image = imagePath;
    }

    // Update the user by ID
    const updatedRecruiter = await userModel.findByIdAndUpdate(id, updateData, {
      new: true,
    });

    if (!updatedRecruiter) {
      return res
        .status(404)
        .json({ success: false, message: "Recruiter not found" });
    }

    res.status(200).json({ success: true, data: updatedRecruiter });
  } catch (error) {
    console.error("Error updating recruiter:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

RegUser.put("/block/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { block } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.error("Invalid ID:", id);
      return res.status(400).json({ error: "Invalid notification ID" });
    }
    const updated = await userModel.findByIdAndUpdate(
      id,
      { block },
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

RegUser.get("/allusers", async (req, res) => {
  try {
    const totalusers = await userModel.countDocuments({ role: "user" });
    if (!totalusers) {
      res.status(404).json({ message: "no data found" });
    }
    res.status(200).json({ total: totalusers });
  } catch (error) {
    res.status(500).json({ message: "Error fetching users data" });
  }
});
RegUser.get("/allhospitals", async (req, res) => {
  try {
    const totalhospitals = await userModel.countDocuments({ role: "hospital" });
    if (!totalhospitals) {
      res.status(404).json({ message: "no data found" });
    }
    res.status(200).json({ total: totalhospitals });
  } catch (error) {
    res.status(500).json({ message: "Error fetching hospital data" });
  }
});
RegUser.post("/login", async (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password || !role) {
    return res.status(400).json({
      success: false,
      message: "Please fill all fields including role",
    });
  }

  try {
    const user = await userModel.findOne({ email });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `Invalid login for role: ${role}`,
      });
    }

    if (user.block) {
      return res.status(403).json({
        success: false,
        message: "User is blocked. Please contact support.",
      });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({
        success: false,
        message: "Invalid password",
      });
    }

    res.status(200).json({
      success: true,
      message: "Login success",
      data: user,
    });
  } catch (error) {
    console.error("Login error", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

RegUser.get("/totalUsers", async (req, res) => {
  try {
    const users = await userModel.find({});
    res.status(200).json({ data: users });
  } catch (error) {
    res.status(404).json({ message: "error" });
  }
});
RegUser.get("/:id", async (req, res) => {
  try {
    const user = await userModel.findById(req.params.id); // Fetch nurse using their ID from the database

    if (!user) {
      return res.status(404).json({ message: "user not found" });
    }

    res.status(200).json(user); // Send nurse data back as a response
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching user data" });
  }
});
export default RegUser;
