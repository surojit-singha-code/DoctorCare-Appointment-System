const mongoose = require("mongoose");
const User = require("../models/User");
const Appointment = require("../models/Appointment");
const MedicalRecord = require("../models/MedicalRecord");
const Prescription = require("../models/Prescription");
const Review = require("../models/Review");
const Doctor = require("../models/Doctor");
const { createNotification } = require("../utils/notifications");
const { todayISO } = require("../utils/slots");

function calculateAgeFromDOB(dob) {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const [y, m, d] = dob.split("-").map(Number);
  const birth = new Date(y, m - 1, d);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 && age <= 130 ? age : null;
}

const getPatientDashboard = async (req, res) => {
  try {
    const patientId = req.user.id;
    const [user, appointments] = await Promise.all([
      User.findById(patientId).select("-password"),
      Appointment.find({ patient: patientId })
        .populate("doctor", "name specialization hospital location consultationFee image rating")
        .populate("prescription")
        .sort({ date: -1, createdAt: -1 }),
    ]);

    const today = todayISO();
    const upcoming = appointments.filter((a) => Appointment.ACTIVE_STATUSES.includes(a.status));
    const completed = appointments.filter((a) => a.status === "Completed");
    const cancelled = appointments.filter((a) => ["Cancelled", "Rejected"].includes(a.status));

    const futureUpcoming = upcoming
      .filter((a) => a.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

    const nextAppointment = futureUpcoming[0] || upcoming[0] || null;

    // Deduplicated recently booked doctors
    const seen = new Set();
    const recentDoctors = [];
    for (const appt of appointments) {
      if (appt.doctor && !seen.has(appt.doctor._id.toString())) {
        seen.add(appt.doctor._id.toString());
        recentDoctors.push(appt.doctor);
        if (recentDoctors.length >= 4) break;
      }
    }

    res.json({
      user,
      stats: {
        total: appointments.length,
        upcoming: upcoming.length,
        completed: completed.length,
        cancelled: cancelled.length,
      },
      nextAppointment,
      recentDoctors,
      recentAppointments: appointments.slice(0, 5),
    });
  } catch (error) {
    console.error("Patient dashboard error:", error.message);
    res.status(500).json({ message: "Failed to load patient dashboard" });
  }
};

const getPatientProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (error) {
    console.error("Get patient profile error:", error.message);
    res.status(500).json({ message: "Failed to load profile" });
  }
};

const updatePatientProfile = async (req, res) => {
  try {
    const {
      name,
      phone,
      language,
      avatar,
      dob,
      age,
      gender,
      height,
      weight,
      bloodGroup,
      address,
      emergencyContact,
    } = req.body;

    if (name !== undefined && !String(name).trim()) {
      return res.status(400).json({ message: "Full name cannot be empty" });
    }
    if (phone !== undefined && !String(phone).trim()) {
      return res.status(400).json({ message: "Phone number cannot be empty" });
    }

    const numericChecks = [
      ["Age", age, 0, 130],
      ["Height", height, 30, 300],
      ["Weight", weight, 1, 500],
    ];
    for (const [label, val, min, max] of numericChecks) {
      if (val !== undefined && val !== null && val !== "") {
        const n = Number(val);
        if (Number.isNaN(n) || n <= min || n > max) {
          return res.status(400).json({ message: `${label} must be a valid number` });
        }
      }
    }

    const computedAge = dob ? calculateAgeFromDOB(dob) : age ? Number(age) : null;

    const update = {
      profile: {
        dob: dob || "",
        age: computedAge,
        gender: gender || "",
        height: height ? Number(height) : null,
        weight: weight ? Number(weight) : null,
        bloodGroup: bloodGroup || "",
        address: address || "",
        emergencyContact: {
          name: emergencyContact?.name || "",
          phone: emergencyContact?.phone || "",
          relation: emergencyContact?.relation || "",
        },
      },
    };

    if (name !== undefined) update.name = String(name).trim();
    if (phone !== undefined) update.phone = String(phone).trim();
    if (language !== undefined) update.language = language;
    if (avatar !== undefined) {
      if (avatar && String(avatar).length > 2_000_000) {
        return res.status(400).json({ message: "Profile picture must be under 1.5MB" });
      }
      update.avatar = avatar;
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: update },
      { returnDocument: "after", runValidators: true }
    ).select("-password");

    res.json({ message: "Profile updated successfully", user });
  } catch (error) {
    console.error("Update patient profile error:", error.message);
    res.status(400).json({ message: error.message || "Failed to update profile" });
  }
};

const clearOptionalProfile = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        $set: {
          avatar: "",
          profile: {
            dob: "",
            age: null,
            gender: "",
            height: null,
            weight: null,
            bloodGroup: "",
            address: "",
            emergencyContact: { name: "", phone: "", relation: "" },
          },
        },
      },
      { returnDocument: "after" }
    ).select("-password");

    res.json({ message: "Optional profile details cleared", user });
  } catch (error) {
    console.error("Clear profile error:", error.message);
    res.status(500).json({ message: "Failed to clear optional profile details" });
  }
};

const getMedicalRecords = async (req, res) => {
  try {
    const [records, prescriptions, consultations] = await Promise.all([
      MedicalRecord.find({ patient: req.user.id })
        .populate("doctor", "name specialization hospital")
        .sort({ createdAt: -1 }),
      Prescription.find({ patient: req.user.id })
        .populate("doctor", "name specialization qualification hospital")
        .populate("appointment", "date time reason")
        .sort({ createdAt: -1 }),
      Appointment.find({ patient: req.user.id, status: "Completed" })
        .populate("doctor", "name specialization hospital")
        .populate("prescription")
        .sort({ date: -1 }),
    ]);

    res.json({ records, prescriptions, consultations });
  } catch (error) {
    console.error("Get medical records error:", error.message);
    res.status(500).json({ message: "Failed to load medical records" });
  }
};

const addMedicalRecord = async (req, res) => {
  try {
    const { title, recordType, description, fileName, fileType, fileData } = req.body;
    if (!title?.trim()) {
      return res.status(400).json({ message: "Document title is required" });
    }
    if (fileData && String(fileData).length > 3_000_000) {
      return res.status(400).json({ message: "Uploaded file must be under 2MB" });
    }

    const record = await MedicalRecord.create({
      patient: req.user.id,
      title: title.trim(),
      recordType: recordType || "Document",
      description: description?.trim() || "",
      fileName: fileName || "",
      fileType: fileType || "",
      fileData: fileData || "",
      uploadedBy: "patient",
    });

    res.status(201).json({ message: "Medical record uploaded", record });
  } catch (error) {
    console.error("Add medical record error:", error.message);
    res.status(500).json({ message: "Failed to save medical record" });
  }
};

const deleteMedicalRecord = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Record not found" });
    }

    const deleted = await MedicalRecord.findOneAndDelete({
      _id: req.params.id,
      patient: req.user.id,
      uploadedBy: "patient",
    });

    if (!deleted) {
      return res.status(404).json({ message: "Uploaded record not found" });
    }

    res.json({ message: "Medical record removed" });
  } catch (error) {
    console.error("Delete medical record error:", error.message);
    res.status(500).json({ message: "Failed to delete medical record" });
  }
};

const getPatientPrescriptions = async (req, res) => {
  try {
    const prescriptions = await Prescription.find({ patient: req.user.id })
      .populate("doctor", "name specialization qualification hospital location")
      .populate("appointment", "date time reason")
      .sort({ createdAt: -1 });
    res.json(prescriptions);
  } catch (error) {
    console.error("Get prescriptions error:", error.message);
    res.status(500).json({ message: "Failed to load prescriptions" });
  }
};

const submitReview = async (req, res) => {
  try {
    const { appointmentId, rating, comment } = req.body;
    const numericRating = Number(rating);

    if (!mongoose.isValidObjectId(appointmentId) || Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: "Valid appointment and rating (1-5) are required" });
    }

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      patient: req.user.id,
      status: "Completed",
    }).populate("doctor");

    if (!appointment) {
      return res.status(404).json({ message: "Only completed appointments can be reviewed" });
    }

    const existing = await Review.findOne({ appointment: appointment._id });
    if (existing) {
      return res.status(409).json({ message: "You have already reviewed this appointment" });
    }

    const review = await Review.create({
      appointment: appointment._id,
      patient: req.user.id,
      doctor: appointment.doctor._id,
      rating: numericRating,
      comment: comment?.trim() || "",
      status: "Published",
      auditTrail: [
        {
          action: "CREATED",
          by: req.user.id,
          role: "patient",
          note: "Patient submitted review",
        },
      ],
    });

    appointment.review = review._id;
    await appointment.save();

    // Recalculate doctor's average rating from published reviews
    const stats = await Review.aggregate([
      { $match: { doctor: appointment.doctor._id, status: "Published" } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);

    if (stats.length) {
      await Doctor.findByIdAndUpdate(appointment.doctor._id, {
        rating: Math.round(stats[0].avg * 10) / 10,
        totalReviews: stats[0].count,
      });
    }

    if (appointment.doctor?.user) {
      await createNotification({
        userId: appointment.doctor.user,
        type: "NEW_REVIEW",
        title: "New Patient Review",
        message: `${req.user.name} left a ${numericRating}-star review.`,
        link: "/doctor/reviews",
        relatedAppointment: appointment._id,
      });
    }

    res.status(201).json({ message: "Thank you for your review!", review });
  } catch (error) {
    console.error("Submit review error:", error.message);
    res.status(500).json({ message: "Failed to submit review" });
  }
};

module.exports = {
  getPatientDashboard,
  getPatientProfile,
  updatePatientProfile,
  clearOptionalProfile,
  getMedicalRecords,
  addMedicalRecord,
  deleteMedicalRecord,
  getPatientPrescriptions,
  submitReview,
};
