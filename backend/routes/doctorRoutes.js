const express = require("express");
const {
  getDoctors,
  getDoctorById,
  getDoctorSlotsForDate,
} = require("../controllers/doctorController");
const { createDoctor } = require("../controllers/adminController");
const protect = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");

const router = express.Router();

router.get("/", getDoctors);
router.get("/:id/slots", getDoctorSlotsForDate);
router.get("/:id", getDoctorById);
router.post("/", protect, role("admin"), createDoctor);

module.exports = router;
