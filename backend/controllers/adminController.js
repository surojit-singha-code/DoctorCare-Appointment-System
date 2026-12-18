const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const Specialization = require("../models/Specialization");
const Review = require("../models/Review");
const PlatformSetting = require("../models/PlatformSetting");
const { createNotification } = require("../utils/notifications");
const { todayISO } = require("../utils/slots");

function toMonthKey(dateInput) {
  if (!dateInput) return "";
  if (typeof dateInput === "string" && /^\d{4}-\d{2}/.test(dateInput)) {
    return dateInput.slice(0, 7);
  }
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 7);
}

const getOverview = async (req, res) => {
  try {
    const today = todayISO();
    const [users, doctors, appointments] = await Promise.all([
      User.find().select("name email phone role isActive createdAt").sort({ createdAt: -1 }),
      Doctor.find({ isDeleted: { $ne: true } }).sort({ createdAt: -1 }),
      Appointment.find()
        .populate("patient", "name email phone")
        .populate("doctor", "name specialization hospital consultationFee")
        .sort({ date: -1, createdAt: -1 }),
    ]);

    const patients = users.filter((u) => u.role === "user");
    const stats = {
      totalPatients: patients.length,
      totalDoctors: doctors.length,
      activeDoctors: doctors.filter((d) => d.isActive && d.approvalStatus === "Approved").length,
      pendingApprovals: doctors.filter((d) => d.approvalStatus === "Pending").length,
      totalAppointments: appointments.length,
      todayAppointments: appointments.filter((a) => a.date === today).length,
      upcomingAppointments: appointments.filter((a) => ["Confirmed", "Upcoming"].includes(a.status)).length,
      pendingAppointments: appointments.filter((a) => a.status === "Pending").length,
      completedAppointments: appointments.filter((a) => a.status === "Completed").length,
      cancelledAppointments: appointments.filter((a) => ["Cancelled", "Rejected"].includes(a.status)).length,
    };

    // Monthly bookings & growth charts
    const monthlyBookingsMap = {};
    const patientGrowthMap = {};
    const doctorGrowthMap = {};

    for (const a of appointments) {
      const m = toMonthKey(a.date);
      if (m) monthlyBookingsMap[m] = (monthlyBookingsMap[m] || 0) + 1;
    }
    for (const p of patients) {
      const m = toMonthKey(p.createdAt);
      if (m) patientGrowthMap[m] = (patientGrowthMap[m] || 0) + 1;
    }
    for (const d of doctors) {
      const m = toMonthKey(d.createdAt);
      if (m) doctorGrowthMap[m] = (doctorGrowthMap[m] || 0) + 1;
    }

    const allMonths = Array.from(
      new Set([
        ...Object.keys(monthlyBookingsMap),
        ...Object.keys(patientGrowthMap),
        ...Object.keys(doctorGrowthMap),
      ])
    )
      .sort()
      .slice(-6);

    const charts = {
      monthlyBookings: allMonths.map((m) => ({ month: m, count: monthlyBookingsMap[m] || 0 })),
      patientGrowth: allMonths.map((m) => ({ month: m, count: patientGrowthMap[m] || 0 })),
      doctorGrowth: allMonths.map((m) => ({ month: m, count: doctorGrowthMap[m] || 0 })),
      statusDistribution: [
        { label: "Pending", count: stats.pendingAppointments },
        { label: "Confirmed/Upcoming", count: stats.upcomingAppointments },
        { label: "Completed", count: stats.completedAppointments },
        { label: "Cancelled/Rejected", count: stats.cancelledAppointments },
      ],
    };

    res.json({
      stats,
      charts,
      users,
      doctors,
      appointments,
    });
  } catch (error) {
    console.error("Admin overview error:", error.message);
    res.status(500).json({ message: "Failed to load admin overview" });
  }
};

const getDoctorsAdmin = async (req, res) => {
  try {
    const [doctors, apptCounts] = await Promise.all([
      Doctor.find({ isDeleted: { $ne: true } }).sort({ createdAt: -1 }),
      Appointment.aggregate([{ $group: { _id: "$doctor", count: { $sum: 1 } } }]),
    ]);

    const countMap = new Map(apptCounts.map((c) => [String(c._id), c.count]));
    const enriched = doctors.map((d) => ({
      ...d.toObject(),
      appointmentCount: countMap.get(String(d._id)) || 0,
    }));

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ message: "Failed to load doctors" });
  }
};

const createDoctor = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      specialization,
      qualification,
      registrationNumber,
      experience,
      hospital,
      location,
      clinicAddress,
      bio,
      languages,
      consultationFee,
      availableSlots,
      approvalStatus,
    } = req.body;

    if (!name?.trim() || !specialization?.trim()) {
      return res.status(400).json({ message: "Doctor name and specialization are required" });
    }

    let linkedUser = null;
    const cleanEmail = email?.trim().toLowerCase();

    if (cleanEmail) {
      const existingUser = await User.findOne({ email: cleanEmail });
      if (existingUser) {
        return res.status(409).json({ message: "A user account already exists with this email" });
      }
      const rawPassword = password && password.length >= 6 ? password : "Doctor@123";
      linkedUser = await User.create({
        name: name.trim(),
        email: cleanEmail,
        phone: phone?.trim() || "9000000000",
        password: await bcrypt.hash(rawPassword, 10),
        role: "doctor",
        isActive: true,
      });
    }

    const slots = Array.isArray(availableSlots)
      ? availableSlots
      : String(availableSlots || "10:00 AM, 11:00 AM, 4:00 PM")
          .split(",")
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean);

    const doctor = await Doctor.create({
      user: linkedUser?._id || null,
      name: name.trim(),
      email: cleanEmail || "",
      phone: phone?.trim() || "",
      specialization: specialization.trim(),
      qualification: qualification?.trim() || "MBBS",
      registrationNumber: registrationNumber?.trim() || "",
      experience: Number(experience) || 0,
      hospital: hospital?.trim() || "",
      location: location?.trim() || "",
      clinicAddress: clinicAddress?.trim() || "",
      bio: bio?.trim() || "",
      languages: Array.isArray(languages) && languages.length ? languages : ["English"],
      consultationFee: Number(consultationFee) || 500,
      availableSlots: slots,
      approvalStatus: approvalStatus || "Approved",
      isActive: true,
      isDeleted: false,
    });

    await Specialization.updateOne(
      { name: doctor.specialization },
      { $setOnInsert: { name: doctor.specialization, isActive: true } },
      { upsert: true }
    );

    res.status(201).json({
      message: linkedUser
        ? `Doctor added with login account (${cleanEmail})`
        : "Doctor added successfully",
      doctor,
    });
  } catch (error) {
    console.error("Create doctor error:", error.message);
    res.status(400).json({ message: error.message || "Failed to add doctor" });
  }
};

const updateDoctor = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    const doctor = await Doctor.findOne({ _id: req.params.id, isDeleted: { $ne: true } });
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });

    const {
      name,
      phone,
      specialization,
      qualification,
      registrationNumber,
      experience,
      hospital,
      location,
      clinicAddress,
      bio,
      consultationFee,
      availableSlots,
      approvalStatus,
      isActive,
      applyPendingCredentials,
    } = req.body;

    if (applyPendingCredentials && doctor.pendingCredentialChanges) {
      const p = doctor.pendingCredentialChanges;
      if (p.name) doctor.name = p.name;
      if (p.specialization) doctor.specialization = p.specialization;
      if (p.qualification) doctor.qualification = p.qualification;
      if (p.registrationNumber !== undefined) doctor.registrationNumber = p.registrationNumber;
      doctor.pendingCredentialChanges = null;
    }

    if (name !== undefined) doctor.name = String(name).trim();
    if (phone !== undefined) doctor.phone = String(phone).trim();
    if (specialization !== undefined) {
      doctor.specialization = String(specialization).trim();
      await Specialization.updateOne(
        { name: doctor.specialization },
        { $setOnInsert: { name: doctor.specialization, isActive: true } },
        { upsert: true }
      );
    }
    if (qualification !== undefined) doctor.qualification = String(qualification).trim();
    if (registrationNumber !== undefined) doctor.registrationNumber = String(registrationNumber).trim();
    if (experience !== undefined) doctor.experience = Number(experience) || 0;
    if (hospital !== undefined) doctor.hospital = String(hospital).trim();
    if (location !== undefined) doctor.location = String(location).trim();
    if (clinicAddress !== undefined) doctor.clinicAddress = String(clinicAddress).trim();
    if (bio !== undefined) doctor.bio = String(bio).trim();
    if (consultationFee !== undefined) doctor.consultationFee = Number(consultationFee) || 0;
    if (Array.isArray(availableSlots)) doctor.availableSlots = availableSlots;
    if (approvalStatus && ["Pending", "Approved", "Rejected"].includes(approvalStatus)) {
      doctor.approvalStatus = approvalStatus;
    }
    if (typeof isActive === "boolean") {
      doctor.isActive = isActive;
      if (doctor.user) {
        await User.findByIdAndUpdate(doctor.user, { isActive });
      }
    }

    await doctor.save();
    res.json({ message: "Doctor updated", doctor });
  } catch (error) {
    console.error("Update doctor error:", error.message);
    res.status(400).json({ message: error.message || "Failed to update doctor" });
  }
};

const setDoctorApproval = async (req, res) => {
  try {
    const { status } = req.body;
    if (!mongoose.isValidObjectId(req.params.id) || !["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({ message: "Valid doctor and approval status required" });
    }

    const doctor = await Doctor.findOneAndUpdate(
      { _id: req.params.id, isDeleted: { $ne: true } },
      { approvalStatus: status, isActive: status === "Approved" },
      { returnDocument: "after" }
    );
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });

    if (doctor.user) {
      await createNotification({
        userId: doctor.user,
        type: "SYSTEM",
        title: `Doctor Registration ${status}`,
        message:
          status === "Approved"
            ? "Your doctor profile has been approved and is now visible to patients."
            : "Your doctor registration was not approved. Please contact admin.",
        link: "/doctor/profile",
      });
    }

    res.json({ message: `Doctor ${status.toLowerCase()}`, doctor });
  } catch (error) {
    res.status(500).json({ message: "Failed to update doctor approval" });
  }
};

const removeDoctor = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    const doctor = await Doctor.findOne({ _id: req.params.id, isDeleted: { $ne: true } });
    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    const appointmentCount = await Appointment.countDocuments({ doctor: doctor._id });

    // Preserve historical appointment/medical records and linked user credentials safely via soft deletion
    doctor.isActive = false;
    doctor.isDeleted = true;
    doctor.deletedAt = new Date();
    await doctor.save();

    if (doctor.user) {
      await User.findByIdAndUpdate(doctor.user, { isActive: false });
    }

    res.json({
      message:
        appointmentCount > 0
          ? `Doctor deactivated and removed from public search (${appointmentCount} historical appointment record(s) preserved).`
          : "Doctor removed from active listings.",
      softDeleted: true,
      appointmentCount,
      doctorId: doctor._id,
    });
  } catch (error) {
    console.error("Remove doctor error:", error.message);
    res.status(500).json({ message: "Failed to remove doctor" });
  }
};

const getPatientsAdmin = async (req, res) => {
  try {
    const [patients, apptStats] = await Promise.all([
      User.find({ role: "user" })
        .select("name email phone language isActive createdAt profile.gender profile.age")
        .sort({ createdAt: -1 }),
      Appointment.aggregate([
        {
          $group: {
            _id: "$patient",
            total: { $sum: 1 },
            completed: { $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const statMap = new Map(apptStats.map((s) => [String(s._id), s]));
    const result = patients.map((p) => ({
      ...p.toObject(),
      appointmentStats: statMap.get(String(p._id)) || { total: 0, completed: 0 },
    }));

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: "Failed to load patients" });
  }
};

const getPatientDetailAdmin = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Patient not found" });
    }

    // Administrative overview only — excludes private medical documents & clinical notes
    const [patient, appointments] = await Promise.all([
      User.findOne({ _id: req.params.id, role: "user" }).select(
        "name email phone language isActive createdAt profile.age profile.gender profile.address"
      ),
      Appointment.find({ patient: req.params.id })
        .select("doctor date time status consultationFee cancellationReason createdAt")
        .populate("doctor", "name specialization hospital")
        .sort({ date: -1 }),
    ]);

    if (!patient) return res.status(404).json({ message: "Patient not found" });

    res.json({ patient, appointments });
  } catch (error) {
    res.status(500).json({ message: "Failed to load patient details" });
  }
};

const togglePatientStatus = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Patient not found" });
    }

    const { isActive } = req.body;
    if (typeof isActive !== "boolean") {
      return res.status(400).json({ message: "isActive boolean is required" });
    }

    const patient = await User.findOneAndUpdate(
      { _id: req.params.id, role: "user" },
      { isActive },
      { returnDocument: "after" }
    ).select("-password");

    if (!patient) return res.status(404).json({ message: "Patient not found" });
    res.json({
      message: `Patient account ${isActive ? "activated" : "deactivated"}`,
      patient,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to update patient status" });
  }
};

const cancelAppointmentAdmin = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const reason = req.body?.reason?.trim() || "Cancelled by administrator";
    const updated = await Appointment.findOneAndUpdate(
      { _id: req.params.id, status: { $in: Appointment.ACTIVE_STATUSES } },
      {
        status: "Cancelled",
        cancellationReason: reason,
        cancelledBy: "admin",
      },
      { returnDocument: "after" }
    )
      .populate("patient", "name")
      .populate("doctor", "name user");

    if (!updated) return res.status(404).json({ message: "Active appointment not found" });

    await Promise.all([
      createNotification({
        userId: updated.patient?._id,
        type: "APPOINTMENT_CANCELLED",
        title: "Appointment Cancelled by Admin",
        message: `Your appointment with ${updated.doctor?.name} on ${updated.date} at ${updated.time} was cancelled. Reason: ${reason}`,
        link: "/patient/appointments",
        relatedAppointment: updated._id,
      }),
      updated.doctor?.user
        ? createNotification({
            userId: updated.doctor.user,
            type: "APPOINTMENT_CANCELLED",
            title: "Appointment Cancelled by Admin",
            message: `Appointment with ${updated.patient?.name} on ${updated.date} at ${updated.time} was cancelled by admin.`,
            link: "/doctor/appointments",
            relatedAppointment: updated._id,
          })
        : Promise.resolve(),
    ]);

    res.json({ message: "Appointment cancelled", appointment: updated });
  } catch (error) {
    res.status(500).json({ message: "Failed to cancel appointment" });
  }
};

const getSpecializations = async (req, res) => {
  try {
    const [specs, counts] = await Promise.all([
      Specialization.find().sort({ name: 1 }),
      Doctor.aggregate([
        { $match: { isDeleted: { $ne: true } } },
        { $group: { _id: "$specialization", count: { $sum: 1 } } },
      ]),
    ]);
    const map = new Map(counts.map((c) => [c._id, c.count]));
    res.json(
      specs.map((s) => ({
        ...s.toObject(),
        doctorCount: map.get(s.name) || 0,
      }))
    );
  } catch (error) {
    res.status(500).json({ message: "Failed to load specializations" });
  }
};

const createSpecialization = async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: "Specialization name is required" });

    const exists = await Specialization.findOne({
      name: new RegExp(`^${name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
    });
    if (exists) return res.status(409).json({ message: "Specialization already exists" });

    const spec = await Specialization.create({
      name: name.trim(),
      description: description?.trim() || "",
      isActive: true,
    });
    res.status(201).json({ message: "Specialization added", specialization: spec });
  } catch (error) {
    res.status(500).json({ message: "Failed to create specialization" });
  }
};

const updateSpecialization = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Specialization not found" });
    }
    const spec = await Specialization.findById(req.params.id);
    if (!spec) return res.status(404).json({ message: "Specialization not found" });

    const oldName = spec.name;
    const { name, description, isActive } = req.body;
    if (name?.trim() && name.trim() !== oldName) {
      spec.name = name.trim();
      await Doctor.updateMany({ specialization: oldName }, { specialization: spec.name });
    }
    if (description !== undefined) spec.description = String(description).trim();
    if (typeof isActive === "boolean") spec.isActive = isActive;

    await spec.save();
    res.json({ message: "Specialization updated", specialization: spec });
  } catch (error) {
    res.status(500).json({ message: "Failed to update specialization" });
  }
};

const deleteSpecialization = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Specialization not found" });
    }
    const spec = await Specialization.findById(req.params.id);
    if (!spec) return res.status(404).json({ message: "Specialization not found" });

    const assignedCount = await Doctor.countDocuments({
      specialization: spec.name,
      isDeleted: { $ne: true },
    });
    if (assignedCount > 0) {
      return res.status(409).json({
        message: `Cannot remove "${spec.name}": ${assignedCount} active doctor(s) are assigned to it. Reassign them first.`,
      });
    }

    await Specialization.findByIdAndDelete(spec._id);
    res.json({ message: "Specialization removed" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete specialization" });
  }
};

const getReviewsAdmin = async (req, res) => {
  try {
    const reviews = await Review.find()
      .populate("patient", "name email")
      .populate("doctor", "name specialization")
      .populate("appointment", "date")
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: "Failed to load reviews" });
  }
};

const moderateReview = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Review not found" });
    }

    const { status, moderationNote } = req.body;
    if (!["Published", "Hidden"].includes(status)) {
      return res.status(400).json({ message: "Status must be Published or Hidden" });
    }

    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: "Review not found" });

    review.status = status;
    review.moderationNote = moderationNote?.trim() || "";
    review.moderatedBy = req.user.id;
    review.moderatedAt = new Date();
    review.auditTrail.push({
      action: `MODERATED_${status.toUpperCase()}`,
      by: req.user.id,
      role: "admin",
      note: review.moderationNote,
    });
    await review.save();

    // Recalculate doctor rating from remaining published reviews
    const stats = await Review.aggregate([
      { $match: { doctor: review.doctor, status: "Published" } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);

    await Doctor.findByIdAndUpdate(review.doctor, {
      rating: stats.length ? Math.round(stats[0].avg * 10) / 10 : 4.5,
      totalReviews: stats.length ? stats[0].count : 0,
    });

    res.json({ message: `Review marked as ${status}`, review });
  } catch (error) {
    res.status(500).json({ message: "Failed to moderate review" });
  }
};

const getReports = async (req, res) => {
  try {
    const [appointments, doctors, totalPatients] = await Promise.all([
      Appointment.find()
        .populate("doctor", "name specialization consultationFee")
        .sort({ date: -1 }),
      Doctor.find({ isDeleted: { $ne: true } }),
      User.countDocuments({ role: "user" }),
    ]);

    const monthlyMap = {};
    const doctorBookingMap = {};
    const specMap = {};

    for (const a of appointments) {
      const m = toMonthKey(a.date);
      if (m) {
        if (!monthlyMap[m]) monthlyMap[m] = { month: m, total: 0, completed: 0, cancelled: 0 };
        monthlyMap[m].total += 1;
        if (a.status === "Completed") monthlyMap[m].completed += 1;
        if (["Cancelled", "Rejected"].includes(a.status)) monthlyMap[m].cancelled += 1;
      }

      if (a.doctor) {
        const dId = String(a.doctor._id);
        if (!doctorBookingMap[dId]) {
          doctorBookingMap[dId] = {
            doctorId: dId,
            name: a.doctor.name,
            specialization: a.doctor.specialization,
            bookings: 0,
            completed: 0,
          };
        }
        doctorBookingMap[dId].bookings += 1;
        if (a.status === "Completed") doctorBookingMap[dId].completed += 1;

        const spec = a.doctor.specialization;
        specMap[spec] = (specMap[spec] || 0) + 1;
      }
    }

    const total = appointments.length;
    const completed = appointments.filter((a) => a.status === "Completed").length;
    const cancelled = appointments.filter((a) => ["Cancelled", "Rejected"].includes(a.status)).length;

    res.json({
      summary: {
        totalAppointments: total,
        completedAppointments: completed,
        cancelledAppointments: cancelled,
        cancellationRate: total ? Math.round((cancelled / total) * 100) : 0,
        totalPatients,
        totalDoctors: doctors.length,
      },
      monthly: Object.values(monthlyMap).sort((a, b) => a.month.localeCompare(b.month)),
      mostBookedDoctors: Object.values(doctorBookingMap)
        .sort((a, b) => b.bookings - a.bookings)
        .slice(0, 10),
      popularSpecializations: Object.entries(specMap)
        .map(([specialization, count]) => ({ specialization, count }))
        .sort((a, b) => b.count - a.count),
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to generate reports" });
  }
};

const exportReportCSV = async (req, res) => {
  try {
    const type = req.query.type || "appointments";
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

    let csv = "";
    if (type === "doctors") {
      const doctors = await Doctor.find({ isDeleted: { $ne: true } }).sort({ name: 1 });
      csv = "Name,Specialization,Hospital,Location,Experience,Fee,Rating,Status,Active\n";
      csv += doctors
        .map((d) =>
          [d.name, d.specialization, d.hospital, d.location, d.experience, d.consultationFee, d.rating, d.approvalStatus, d.isActive]
            .map(esc)
            .join(",")
        )
        .join("\n");
    } else if (type === "patients") {
      const patients = await User.find({ role: "user" }).sort({ createdAt: -1 });
      csv = "Name,Email,Phone,Language,Active,RegisteredAt\n";
      csv += patients
        .map((p) =>
          [p.name, p.email, p.phone, p.language, p.isActive, p.createdAt?.toISOString()]
            .map(esc)
            .join(",")
        )
        .join("\n");
    } else {
      const appts = await Appointment.find()
        .populate("patient", "name email")
        .populate("doctor", "name specialization")
        .sort({ date: -1 });
      csv = "Date,Time,Patient,Doctor,Specialization,Status,Fee,Reason\n";
      csv += appts
        .map((a) =>
          [
            a.date,
            a.time,
            a.patient?.name,
            a.doctor?.name,
            a.doctor?.specialization,
            a.status,
            a.consultationFee,
            a.reason,
          ]
            .map(esc)
            .join(",")
        )
        .join("\n");
    }

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="doctorcare-${type}-report.csv"`);
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: "Failed to export CSV" });
  }
};

const getSettingsAdmin = async (req, res) => {
  try {
    let settings = await PlatformSetting.findOne({ key: "global" });
    if (!settings) settings = await PlatformSetting.create({ key: "global" });
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: "Failed to load platform settings" });
  }
};

const updateSettingsAdmin = async (req, res) => {
  try {
    const {
      platformName,
      supportEmail,
      supportPhone,
      emergencyHelplines,
      supportedLanguages,
      allowNewRegistrations,
    } = req.body;

    const update = {};
    if (platformName !== undefined) update.platformName = String(platformName).trim();
    if (supportEmail !== undefined) update.supportEmail = String(supportEmail).trim();
    if (supportPhone !== undefined) update.supportPhone = String(supportPhone).trim();
    if (Array.isArray(emergencyHelplines)) update.emergencyHelplines = emergencyHelplines;
    if (Array.isArray(supportedLanguages)) update.supportedLanguages = supportedLanguages;
    if (typeof allowNewRegistrations === "boolean") {
      update.allowNewRegistrations = allowNewRegistrations;
    }

    const settings = await PlatformSetting.findOneAndUpdate(
      { key: "global" },
      { $set: update },
      { upsert: true, returnDocument: "after" }
    );

    res.json({ message: "Platform settings saved", settings });
  } catch (error) {
    res.status(500).json({ message: "Failed to save platform settings" });
  }
};

module.exports = {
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
};
