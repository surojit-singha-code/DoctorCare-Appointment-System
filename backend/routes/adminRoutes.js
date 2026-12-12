const router = require("express").Router();
const protect = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const User = require("../models/User");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");

router.use(protect, role("admin"));

router.get("/overview", async (req, res) => {
  const [users, doctors, appointments] = await Promise.all([
    User.find().select("name email role"),
    Doctor.find().sort({ name: 1 }),
    Appointment.find().populate("patient", "name").populate("doctor", "name").sort({ date: -1 }),
  ]);
  res.json({ users, doctors, appointments });
});

router.delete("/doctors/:id", async (req, res) => {
  if (await Doctor.exists({ _id: req.params.id, user: { $ne: null } })) {
    return res.status(403).json({ message: "This doctor has a login account and cannot be removed" });
  }
  if (await Appointment.exists({ doctor: req.params.id })) {
    return res.status(409).json({ message: "This doctor has appointments and cannot be removed" });
  }
  await Doctor.findByIdAndDelete(req.params.id);
  res.json({ message: "Doctor removed" });
});

router.put("/appointments/:id/cancel", async (req, res) => {
  const updated = await Appointment.findOneAndUpdate({ _id: req.params.id, status: "Upcoming" }, { status: "Cancelled" });
  if (!updated) return res.status(404).json({ message: "Upcoming appointment not found" });
  res.json({ message: "Cancelled" });
});

module.exports = router;
