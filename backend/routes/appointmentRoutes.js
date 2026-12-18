const express = require("express");
const {
  createAppointment,
  getMyAppointments,
  getAppointmentById,
  getBookedSlots,
  cancelAppointment,
  rescheduleAppointment,
} = require("../controllers/appointmentController");
const protect = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");

const router = express.Router();

router.post("/", protect, role("user"), createAppointment);
router.get("/my", protect, role("user"), getMyAppointments);
router.get("/booked-slots", protect, getBookedSlots);
router.get("/:id", protect, getAppointmentById);
router.put("/:id/cancel", protect, role("user"), cancelAppointment);
router.put("/:id/reschedule", protect, role("user"), rescheduleAppointment);

module.exports = router;
