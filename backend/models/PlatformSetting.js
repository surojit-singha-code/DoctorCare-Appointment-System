const mongoose = require("mongoose");

const platformSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "global",
      unique: true,
    },
    platformName: {
      type: String,
      default: "Doctor Care Appointment System",
      trim: true,
    },
    supportEmail: {
      type: String,
      default: "support@doctorcare.in",
      trim: true,
    },
    supportPhone: {
      type: String,
      default: "+91 1800-120-4500",
      trim: true,
    },
    emergencyHelplines: {
      type: [
        {
          number: { type: String, required: true },
          label: { type: String, required: true },
        },
      ],
      default: [
        { number: "112", label: "National Emergency Number" },
        { number: "108", label: "Ambulance" },
        { number: "102", label: "Ambulance for Mothers & Newborns" },
        { number: "1098", label: "Childline" },
        { number: "14416", label: "Tele-MANAS Mental Health Support" },
      ],
    },
    supportedLanguages: {
      type: [String],
      default: ["English", "Bengali", "Hindi", "Marathi"],
    },
    allowNewRegistrations: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PlatformSetting", platformSettingSchema);
