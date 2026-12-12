const express = require("express");
const {
  getDoctors,
  getDoctorById,
  createDoctor,
} = require("../controllers/doctorController");
const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");

const router = express.Router();

const role = require("../middleware/roleMiddleware");
const Doctor = require("../models/Doctor");

router.put("/me/slots", protect, role("doctor"), async (req, res) => {
  const slots = req.body.slots;
  if (!Array.isArray(slots) || !slots.every((s) => /^(1[0-2]|[1-9]):[0-5]\d (AM|PM)$/.test(s))) {
    return res.status(400).json({ message: "Use times like 10:00 AM" });
  }
  res.json(await Doctor.findOneAndUpdate({ user: req.user.id }, { availableSlots: slots }, { returnDocument: "after" }));
});

router.get("/", getDoctors);
router.get("/:id", getDoctorById);
router.post("/", protect, adminOnly, createDoctor);

module.exports = router;
