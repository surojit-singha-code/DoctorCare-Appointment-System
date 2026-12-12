const router = require("express").Router();
const PlatformSetting = require("../models/PlatformSetting");
const Specialization = require("../models/Specialization");
const BRAND = require("../constants/brand");

router.get("/info", async (req, res) => {
  try {
    const [settings, specializations] = await Promise.all([
      PlatformSetting.findOne({ key: "global" }),
      Specialization.find({ isActive: true }).sort({ name: 1 }),
    ]);

    res.json({
      platformName: settings?.platformName || BRAND.APP_NAME,
      supportEmail: settings?.supportEmail || "support@doctorcare.in",
      supportPhone: settings?.supportPhone || "+91 1800-120-4500",
      emergencyHelplines: settings?.emergencyHelplines || [],
      supportedLanguages: settings?.supportedLanguages || ["English", "Bengali", "Hindi", "Marathi"],
      allowNewRegistrations: settings?.allowNewRegistrations !== false,
      specializations,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to load platform info" });
  }
});

module.exports = router;
