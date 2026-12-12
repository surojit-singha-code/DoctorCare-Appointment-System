const mongoose = require("mongoose");

const doctorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      default: "",
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      default: "",
      trim: true,
    },

    specialization: {
      type: String,
      required: true,
      trim: true,
    },

    qualification: {
      type: String,
      default: "MBBS",
      trim: true,
    },

    registrationNumber: {
      type: String,
      default: "",
      trim: true,
    },

    experience: {
      type: Number,
      default: 0,
      min: 0,
    },

    hospital: {
      type: String,
      default: "",
      trim: true,
    },

    location: {
      type: String,
      default: "",
      trim: true,
    },

    clinicAddress: {
      type: String,
      default: "",
      trim: true,
    },

    bio: {
      type: String,
      default: "",
      trim: true,
    },

    languages: {
      type: [String],
      default: ["English"],
    },

    consultationFee: {
      type: Number,
      default: 500,
      min: 0,
    },

    rating: {
      type: Number,
      default: 4.5,
      min: 0,
      max: 5,
    },

    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
    },

    image: {
      type: String,
      default: "",
    },

    availableSlots: {
      type: [String],
      default: [],
    },

    availability: {
      workingDays: {
        type: [String],
        default: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      },
      startTime: { type: String, default: "09:00" },
      endTime: { type: String, default: "18:00" },
      slotDuration: { type: Number, default: 30 },
      breakStart: { type: String, default: "13:00" },
      breakEnd: { type: String, default: "14:00" },
      holidays: { type: [String], default: [] },
      blockedSlots: {
        type: [
          {
            date: { type: String, required: true },
            time: { type: String, required: true },
            reason: { type: String, default: "" },
          },
        ],
        default: [],
      },
    },

    approvalStatus: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Approved",
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },

    deletedAt: {
      type: Date,
      default: null,
    },

    pendingCredentialChanges: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

doctorSchema.index({ isActive: 1, isDeleted: 1, approvalStatus: 1 });
doctorSchema.index({ specialization: 1 });

module.exports = mongoose.model("Doctor", doctorSchema);
