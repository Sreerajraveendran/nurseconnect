// Example in Express.js
import axios from "axios";
import express from "express";
const phoneverif = express.Router();

phoneverif.get("/validate-phone", async (req, res) => {
  const phone = req.query.phone;

  try {
    const response = await axios.get(`http://apilayer.net/api/validate`, {
      params: {
        access_key: "22551fa588dcc316f491fe744cd7aaa0",
        number: phone,
        country_code: "",
        format: 1,
      },
    });

    res.json(response.data);
  } catch (error) {
    console.error("NumVerify error:", error.message);
    res.status(500).json({ error: "Something went wrong" });
  }
});

export default phoneverif;
