const router = require("express").Router();
const protect = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const {
  getDoctorDashboard,
  getDoctorOwnProfile,
  updateDoctorOwnProfile,
  getDoctorAppointments,
  acceptAppointment,
  rejectAppointment,
  completeAppointment,
  cancelDoctorAppointment,
  rescheduleDoctorAppointment,
  updateRemarks,
  getDoctorPatients,
  getDoctorPatientDetail,
  getAvailability,
  updateAvailability,
  blockSlot,
  unblockSlot,
  getDoctorPrescriptions,
  savePrescription,
  getDoctorReviews,
  reportReview,
  getDoctorEarnings,
} = require("../controllers/doctorPortalController");

router.use(protect, role("doctor"));

router.get("/dashboard", getDoctorDashboard);
router.get("/profile", getDoctorOwnProfile);
router.put("/profile", updateDoctorOwnProfile);
router.get("/appointments", getDoctorAppointments);
router.put("/appointments/:id/accept", acceptAppointment);
router.put("/appointments/:id/reject", rejectAppointment);
router.put("/appointments/:id/complete", completeAppointment);
router.put("/appointments/:id/cancel", cancelDoctorAppointment);
router.put("/appointments/:id/reschedule", rescheduleDoctorAppointment);
router.put("/appointments/:id/remarks", updateRemarks);
router.get("/patients", getDoctorPatients);
router.get("/patients/:patientId", getDoctorPatientDetail);
router.get("/availability", getAvailability);
router.put("/availability", updateAvailability);
router.post("/availability/block-slot", blockSlot);
router.delete("/availability/block-slot", unblockSlot);
router.get("/prescriptions", getDoctorPrescriptions);
router.post("/prescriptions", savePrescription);
router.get("/reviews", getDoctorReviews);
router.put("/reviews/:id/report", reportReview);
router.get("/earnings", getDoctorEarnings);

module.exports = router;
