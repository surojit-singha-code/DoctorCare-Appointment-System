require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const BRAND = require("./constants/brand");

const authRoutes = require("./routes/authRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL
      ? process.env.CLIENT_URL.split(",")
      : "http://localhost:5173",
  })
);
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: `${BRAND.APP_NAME} API running`,
    application: BRAND.APP_NAME,
    status: "success",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/appointments", appointmentRoutes);

app.use("/api/profile", require("./routes/profileRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

const PORT = process.env.PORT || 5000;

connectDB().then(async () => {
  if (process.env.SEED_DEMO === "true") await require("./utils/ensureDemo")();
  app.listen(PORT, () =>
    console.log(`${BRAND.APP_NAME} server running on http://localhost:${PORT}`)
  );
});
