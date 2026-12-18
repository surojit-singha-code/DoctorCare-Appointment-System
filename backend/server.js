require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const BRAND = require("./constants/brand");
const ensureBootstrap = require("./utils/ensureDemo");

const authRoutes = require("./routes/authRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const patientRoutes = require("./routes/patientRoutes");
const doctorPortalRoutes = require("./routes/doctorPortalRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const publicRoutes = require("./routes/publicRoutes");
const profileRoutes = require("./routes/profileRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL
      ? process.env.CLIENT_URL.split(",")
      : "http://localhost:5173",
  })
);
app.use(express.json({ limit: "4mb" }));

app.get("/", (req, res) => {
  res.json({
    message: `${BRAND.APP_NAME} API running`,
    application: BRAND.APP_NAME,
    status: "success",
  });
});

app.use("/api/public", publicRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/patient", patientRoutes);
app.use("/api/doctor", doctorPortalRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/admin", adminRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

const PORT = process.env.PORT || 5000;

connectDB().then(async () => {
  await ensureBootstrap();
  app.listen(PORT, () =>
    console.log(`${BRAND.APP_NAME} server running on http://localhost:${PORT}`)
  );
});
