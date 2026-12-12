const express = require("express");
const {
  createAppointment,
  getMyAppointments,
  getBookedSlots,
  cancelAppointment,
  getDoctorAppointments,
  setStatus,
} = require("../controllers/appointmentController");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

const role = require("../middleware/roleMiddleware");

router.get("/doctor", protect, role("doctor"), getDoctorAppointments);
router.put("/:id/status", protect, role("doctor"), setStatus);
router.post("/", protect, role("user"), createAppointment);
router.get("/my", protect, getMyAppointments);
router.get("/booked-slots", protect, getBookedSlots);
router.put("/:id/cancel", protect, cancelAppointment);

module.exports = router;
