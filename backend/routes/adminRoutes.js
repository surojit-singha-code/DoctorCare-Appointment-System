const router = require("express").Router();
const protect = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const {
  getOverview,
  getDoctorsAdmin,
  createDoctor,
  updateDoctor,
  setDoctorApproval,
  removeDoctor,
  getPatientsAdmin,
  getPatientDetailAdmin,
  togglePatientStatus,
  cancelAppointmentAdmin,
  getSpecializations,
  createSpecialization,
  updateSpecialization,
  deleteSpecialization,
  getReviewsAdmin,
  moderateReview,
  getReports,
  exportReportCSV,
  getSettingsAdmin,
  updateSettingsAdmin,
} = require("../controllers/adminController");

router.use(protect, role("admin"));

router.get("/overview", getOverview);

router.get("/doctors", getDoctorsAdmin);
router.post("/doctors", createDoctor);
router.put("/doctors/:id", updateDoctor);
router.put("/doctors/:id/approval", setDoctorApproval);
router.delete("/doctors/:id", removeDoctor);

router.get("/patients", getPatientsAdmin);
router.get("/patients/:id", getPatientDetailAdmin);
router.put("/patients/:id/status", togglePatientStatus);

router.put("/appointments/:id/cancel", cancelAppointmentAdmin);

router.get("/specializations", getSpecializations);
router.post("/specializations", createSpecialization);
router.put("/specializations/:id", updateSpecialization);
router.delete("/specializations/:id", deleteSpecialization);

router.get("/reviews", getReviewsAdmin);
router.put("/reviews/:id/moderate", moderateReview);

router.get("/reports", getReports);
router.get("/reports/export", exportReportCSV);

router.get("/settings", getSettingsAdmin);
router.put("/settings", updateSettingsAdmin);

module.exports = router;
