const mongoose = require("mongoose");

const medicalRecordSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      default: null,
    },
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    recordType: {
      type: String,
      enum: ["Prescription", "Lab Report", "Document", "Consultation Note"],
      default: "Document",
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    fileName: {
      type: String,
      default: "",
    },
    fileType: {
      type: String,
      default: "",
    },
    fileData: {
      type: String,
      default: "",
    },
    uploadedBy: {
      type: String,
      enum: ["patient", "doctor"],
      default: "patient",
    },
  },
  { timestamps: true }
);

medicalRecordSchema.index({ patient: 1, createdAt: -1 });

module.exports = mongoose.model("MedicalRecord", medicalRecordSchema);
