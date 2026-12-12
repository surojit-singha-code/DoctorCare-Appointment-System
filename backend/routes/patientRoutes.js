const router = require("express").Router();
const protect = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const {
  getPatientDashboard,
  getPatientProfile,
  updatePatientProfile,
  clearOptionalProfile,
  getMedicalRecords,
  addMedicalRecord,
  deleteMedicalRecord,
  getPatientPrescriptions,
  submitReview,
} = require("../controllers/patientController");

router.use(protect, role("user"));

router.get("/dashboard", getPatientDashboard);
router.get("/profile", getPatientProfile);
router.put("/profile", updatePatientProfile);
router.delete("/profile/optional", clearOptionalProfile);
router.get("/records", getMedicalRecords);
router.post("/records", addMedicalRecord);
router.delete("/records/:id", deleteMedicalRecord);
router.get("/prescriptions", getPatientPrescriptions);
router.post("/reviews", submitReview);

module.exports = router;
