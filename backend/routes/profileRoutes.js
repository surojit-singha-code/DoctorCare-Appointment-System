const router = require("express").Router();
const protect = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const {
  getPatientProfile,
  updatePatientProfile,
  clearOptionalProfile,
} = require("../controllers/patientController");

router.use(protect, role("user"));

router.get("/", async (req, res, next) => {
  // Backward-compatible wrapper returning profile subdoc while also supporting full user
  req.legacyProfile = true;
  next();
}, getPatientProfile);

router.put("/", updatePatientProfile);
router.delete("/", clearOptionalProfile);

module.exports = router;
