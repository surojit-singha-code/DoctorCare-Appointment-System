const mongoose = require("mongoose");

const ACTIVE_STATUSES = ["Pending", "Confirmed", "Upcoming"];

const appointmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },

    date: {
      type: String,
      required: true,
    },

    time: {
      type: String,
      required: true,
    },

    reason: {
      type: String,
      default: "",
      trim: true,
    },

    symptoms: {
      type: String,
      default: "",
      trim: true,
    },

    medicalNotes: {
      type: String,
      default: "",
      trim: true,
    },

    consultationFee: {
      type: Number,
      default: 0,
      min: 0,
    },

    paymentStatus: {
      type: String,
      enum: ["Pending", "Recorded", "Waived"],
      default: "Pending",
    },

    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Upcoming", "Completed", "Cancelled", "Rejected"],
      default: "Upcoming",
    },

    doctorRemarks: {
      type: String,
      default: "",
      trim: true,
    },

    diagnosis: {
      type: String,
      default: "",
      trim: true,
    },

    cancellationReason: {
      type: String,
      default: "",
      trim: true,
    },

    cancelledBy: {
      type: String,
      enum: ["patient", "doctor", "admin", ""],
      default: "",
    },

    rejectionReason: {
      type: String,
      default: "",
      trim: true,
    },

    rescheduledFrom: {
      date: { type: String, default: "" },
      time: { type: String, default: "" },
      rescheduledBy: { type: String, default: "" },
      rescheduledAt: { type: Date, default: null },
    },

    prescription: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Prescription",
      default: null,
    },

    review: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Review",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// One active booking per doctor, date and time slot (prevents race-condition double booking)
appointmentSchema.index(
  { doctor: 1, date: 1, time: 1 },
  {
    unique: true,
    name: "unique_active_slot_idx",
    partialFilterExpression: { status: { $in: ACTIVE_STATUSES } },
  }
);

appointmentSchema.index({ patient: 1, date: -1 });
appointmentSchema.index({ doctor: 1, date: 1 });

const Appointment = mongoose.model("Appointment", appointmentSchema);
Appointment.ACTIVE_STATUSES = ACTIVE_STATUSES;

module.exports = Appointment;
