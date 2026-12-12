const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
    },

    language: {
      type: String,
      enum: [
        "English",
        "Bengali",
        "Hindi",
        "Marathi",
        "Tamil",
        "Telugu",
        "Kannada",
      ],
      default: "English",
    },

    avatar: {
      type: String,
      default: "",
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    profile: {
      dob: { type: String, default: "" },
      age: { type: Number, default: null },
      gender: { type: String, default: "" },
      height: { type: Number, default: null },
      weight: { type: Number, default: null },
      bloodGroup: { type: String, default: "" },
      address: { type: String, default: "" },
      emergencyContact: {
        name: { type: String, default: "" },
        phone: { type: String, default: "" },
        relation: { type: String, default: "" },
      },
    },

    settings: {
      emailNotifications: { type: Boolean, default: true },
      smsNotifications: { type: Boolean, default: false },
    },

    role: {
      type: String,
      enum: ["user", "doctor", "admin"],
      default: "user",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("User", userSchema);
