import express from "express";
import cors from "cors";
import "dotenv/config";
import mongoose from "mongoose";
import path from "path";
import RegUser from "./routes/Reg.js";
import jobDetails from "./routes/Jobs.js";
import RegNurse from "./routes/nurse.js";
import router from "./routes/application.js";
import NotificationRouter from "./routes/notificationmessages.js";
import confirmationRoute from "./routes/confirmationRoute.js";
import attendanceRoute from "./routes/attentanceRoute.js";
import Paymentrouter from "./routes/paymentRoute.js";
import NursePayrouter from "./routes/nurseStripe.js";
import ExperienceRoute from "./routes/experienceRoute.js";
import reviewRoute from "./routes/reviewRoute.js";
import phoneverif from "./phoneVerification/phone.js";
import emailroute from "./routes/mailroute.js";
import complaintRoute from "./routes/compliantRoute.js";
const app = express();
const PORT = process.env.PORT || 5000;
mongoose
  .connect("mongodb://localhost:27017/portal")
  .then(() => console.log("mongoDB connected"))
  .catch((err) => console.log("something went wrong", err));

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("uploads"));

app.use("/home", RegUser);
app.use("/job", jobDetails);
app.use("/nurse", RegNurse);
app.use("/api", router);
app.use("/notifications", NotificationRouter);
app.use("/confirmation", confirmationRoute);
app.use("/attendance", attendanceRoute);
app.use("/payment", Paymentrouter);
app.use("/nursePay", NursePayrouter);
app.use("/certificate", ExperienceRoute);
app.use("/ratings", reviewRoute);
app.use("/verif", phoneverif);
app.use("/mail", emailroute);
app.use("/complaint", complaintRoute);
app.use((err, res) => {
  console.error(err);
  res.status(500).json({ message: "Something went wrong" });
});
app.listen(PORT, () => {
  console.log(`server run at http://localhost:${PORT}`);
});
