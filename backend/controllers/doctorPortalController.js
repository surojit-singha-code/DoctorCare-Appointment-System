const mongoose = require("mongoose");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const Prescription = require("../models/Prescription");
const MedicalRecord = require("../models/MedicalRecord");
const Review = require("../models/Review");
const User = require("../models/User");
const { createNotification, notifyAdmins } = require("../utils/notifications");
const {
  DAY_NAMES,
  SLOT_REGEX,
  generateSlotsFromSchedule,
  getDayShortName,
  isPastSlot,
  todayISO,
} = require("../utils/slots");

async function findDoctorForUser(userId) {
  return Doctor.findOne({ user: userId, isDeleted: { $ne: true } });
}

const getDoctorDashboard = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor) return res.status(404).json({ message: "No doctor profile linked to this account" });

    const appointments = await Appointment.find({ doctor: doctor._id })
      .populate("patient", "name phone email avatar profile")
      .populate("prescription")
      .sort({ date: -1, createdAt: -1 });

    const today = todayISO();
    const todayList = appointments.filter((a) => a.date === today);
    const pending = appointments.filter((a) => a.status === "Pending");
    const upcoming = appointments.filter((a) => ["Confirmed", "Upcoming"].includes(a.status));
    const completed = appointments.filter((a) => a.status === "Completed");
    const cancelled = appointments.filter((a) => ["Cancelled", "Rejected"].includes(a.status));

    const getFee = (appt) => (appt.consultationFee > 0 ? appt.consultationFee : doctor.consultationFee || 0);
    const todayEarnings = completed
      .filter((a) => a.date === today)
      .reduce((sum, a) => sum + getFee(a), 0);
    const totalEarnings = completed.reduce((sum, a) => sum + getFee(a), 0);

    res.json({
      doctor,
      stats: {
        total: appointments.length,
        today: todayList.length,
        pending: pending.length,
        upcoming: upcoming.length,
        completed: completed.length,
        cancelled: cancelled.length,
        todayEarnings,
        totalEarnings,
      },
      todayAppointments: todayList,
      recentAppointments: appointments.slice(0, 8),
    });
  } catch (error) {
    console.error("Doctor dashboard error:", error.message);
    res.status(500).json({ message: "Failed to load doctor dashboard" });
  }
};

const getDoctorOwnProfile = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor) return res.status(404).json({ message: "Doctor profile not found" });
    const user = await User.findById(req.user.id).select("name email phone language avatar settings");
    res.json({ doctor, user });
  } catch (error) {
    res.status(500).json({ message: "Failed to load doctor profile" });
  }
};

const updateDoctorOwnProfile = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor) return res.status(404).json({ message: "Doctor profile not found" });

    const {
      phone,
      image,
      experience,
      consultationFee,
      languages,
      hospital,
      location,
      clinicAddress,
      bio,
      // Sensitive credentials: require admin verification if changed
      name,
      specialization,
      qualification,
      registrationNumber,
    } = req.body;

    if (experience !== undefined && (Number.isNaN(Number(experience)) || Number(experience) < 0)) {
      return res.status(400).json({ message: "Experience must be a valid non-negative number" });
    }
    if (consultationFee !== undefined && (Number.isNaN(Number(consultationFee)) || Number(consultationFee) < 0)) {
      return res.status(400).json({ message: "Consultation fee must be a valid non-negative number" });
    }
    if (image && String(image).length > 2_000_000) {
      return res.status(400).json({ message: "Profile image must be under 1.5MB" });
    }

    if (phone !== undefined) {
      doctor.phone = String(phone).trim();
      await User.findByIdAndUpdate(req.user.id, { phone: doctor.phone });
    }
    if (image !== undefined) {
      doctor.image = image;
      await User.findByIdAndUpdate(req.user.id, { avatar: image });
    }
    if (experience !== undefined) doctor.experience = Number(experience);
    if (consultationFee !== undefined) doctor.consultationFee = Number(consultationFee);
    if (Array.isArray(languages)) doctor.languages = languages.filter(Boolean);
    if (hospital !== undefined) doctor.hospital = String(hospital).trim();
    if (location !== undefined) doctor.location = String(location).trim();
    if (clinicAddress !== undefined) doctor.clinicAddress = String(clinicAddress).trim();
    if (bio !== undefined) doctor.bio = String(bio).trim();

    // Check sensitive credential changes
    const pendingChanges = {};
    if (name && name.trim() !== doctor.name) pendingChanges.name = name.trim();
    if (specialization && specialization.trim() !== doctor.specialization) {
      pendingChanges.specialization = specialization.trim();
    }
    if (qualification && qualification.trim() !== doctor.qualification) {
      pendingChanges.qualification = qualification.trim();
    }
    if (registrationNumber !== undefined && registrationNumber.trim() !== (doctor.registrationNumber || "")) {
      pendingChanges.registrationNumber = registrationNumber.trim();
    }

    let credentialMessage = "";
    if (Object.keys(pendingChanges).length > 0) {
      doctor.pendingCredentialChanges = {
        ...pendingChanges,
        requestedAt: new Date(),
      };
      credentialMessage = " Sensitive credential changes were submitted for Admin verification.";
      await notifyAdmins({
        type: "SYSTEM",
        title: "Doctor Credential Verification Request",
        message: `${doctor.name} requested credential updates (${Object.keys(pendingChanges).join(", ")}).`,
        link: "/admin/doctors",
      });
    }

    await doctor.save();
    res.json({
      message: `Profile updated successfully.${credentialMessage}`,
      doctor,
    });
  } catch (error) {
    console.error("Update doctor profile error:", error.message);
    res.status(500).json({ message: "Failed to update doctor profile" });
  }
};

const getDoctorAppointments = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor) return res.status(404).json({ message: "No doctor profile linked" });

    const appointments = await Appointment.find({ doctor: doctor._id })
      .populate("patient", "name phone email avatar profile")
      .populate("prescription")
      .populate("review")
      .sort({ date: 1, time: 1 });

    res.json({ doctor, appointments });
  } catch (error) {
    console.error("Get doctor appointments error:", error.message);
    res.status(500).json({ message: "Failed to load appointments" });
  }
};

const acceptAppointment = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor || !mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const updated = await Appointment.findOneAndUpdate(
      { _id: req.params.id, doctor: doctor._id, status: "Pending" },
      { status: "Confirmed" },
      { returnDocument: "after" }
    )
      .populate("patient", "name phone email")
      .populate("prescription");

    if (!updated) {
      return res.status(404).json({ message: "Pending appointment not found" });
    }

    await createNotification({
      userId: updated.patient._id,
      type: "APPOINTMENT_CONFIRMED",
      title: "Appointment Confirmed",
      message: `${doctor.name} confirmed your appointment on ${updated.date} at ${updated.time}.`,
      link: "/patient/appointments",
      relatedAppointment: updated._id,
    });

    res.json({ message: "Appointment accepted", appointment: updated });
  } catch (error) {
    res.status(500).json({ message: "Failed to accept appointment" });
  }
};

const rejectAppointment = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor || !mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const reason = req.body?.reason?.trim() || "Doctor unavailable for this slot";
    const updated = await Appointment.findOneAndUpdate(
      { _id: req.params.id, doctor: doctor._id, status: "Pending" },
      { status: "Rejected", rejectionReason: reason },
      { returnDocument: "after" }
    ).populate("patient", "name phone email");

    if (!updated) {
      return res.status(404).json({ message: "Pending appointment not found" });
    }

    await createNotification({
      userId: updated.patient._id,
      type: "APPOINTMENT_REJECTED",
      title: "Appointment Declined",
      message: `${doctor.name} could not accept your appointment on ${updated.date} at ${updated.time}. Reason: ${reason}`,
      link: "/patient/appointments",
      relatedAppointment: updated._id,
    });

    res.json({ message: "Appointment rejected", appointment: updated });
  } catch (error) {
    res.status(500).json({ message: "Failed to reject appointment" });
  }
};

const completeAppointment = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor || !mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const { doctorRemarks, diagnosis } = req.body || {};
    const update = {
      status: "Completed",
      paymentStatus: "Recorded",
    };
    if (doctorRemarks !== undefined) update.doctorRemarks = String(doctorRemarks).trim();
    if (diagnosis !== undefined) update.diagnosis = String(diagnosis).trim();

    const updated = await Appointment.findOneAndUpdate(
      {
        _id: req.params.id,
        doctor: doctor._id,
        status: { $in: Appointment.ACTIVE_STATUSES },
      },
      update,
      { returnDocument: "after" }
    )
      .populate("patient", "name phone email")
      .populate("prescription");

    if (!updated) {
      return res.status(404).json({ message: "Active appointment not found" });
    }

    await createNotification({
      userId: updated.patient._id,
      type: "APPOINTMENT_COMPLETED",
      title: "Consultation Completed",
      message: `Your consultation with ${doctor.name} on ${updated.date} is marked completed.`,
      link: "/patient/appointments",
      relatedAppointment: updated._id,
    });

    res.json({ message: "Appointment marked as completed", appointment: updated });
  } catch (error) {
    res.status(500).json({ message: "Failed to complete appointment" });
  }
};

const cancelDoctorAppointment = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor || !mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const reason = req.body?.reason?.trim() || "Cancelled by doctor";
    const updated = await Appointment.findOneAndUpdate(
      {
        _id: req.params.id,
        doctor: doctor._id,
        status: { $in: Appointment.ACTIVE_STATUSES },
      },
      {
        status: "Cancelled",
        cancellationReason: reason,
        cancelledBy: "doctor",
      },
      { returnDocument: "after" }
    ).populate("patient", "name phone email");

    if (!updated) {
      return res.status(404).json({ message: "Active appointment not found" });
    }

    await createNotification({
      userId: updated.patient._id,
      type: "APPOINTMENT_CANCELLED",
      title: "Appointment Cancelled by Doctor",
      message: `${doctor.name} cancelled your appointment on ${updated.date} at ${updated.time}. Reason: ${reason}`,
      link: "/patient/appointments",
      relatedAppointment: updated._id,
    });

    res.json({ message: "Appointment cancelled", appointment: updated });
  } catch (error) {
    res.status(500).json({ message: "Failed to cancel appointment" });
  }
};

const rescheduleDoctorAppointment = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor || !mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const { date, time } = req.body;
    if (!date || !time || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayISO() || isPastSlot(date, time)) {
      return res.status(400).json({ message: "Choose a valid future date and time" });
    }

    const appt = await Appointment.findOne({
      _id: req.params.id,
      doctor: doctor._id,
      status: { $in: Appointment.ACTIVE_STATUSES },
    });
    if (!appt) {
      return res.status(404).json({ message: "Active appointment not found" });
    }

    const conflict = await Appointment.exists({
      _id: { $ne: appt._id },
      doctor: doctor._id,
      date,
      time,
      status: { $in: Appointment.ACTIVE_STATUSES },
    });
    if (conflict) {
      return res.status(409).json({ message: "Another appointment already occupies that slot" });
    }

    appt.rescheduledFrom = {
      date: appt.date,
      time: appt.time,
      rescheduledBy: "doctor",
      rescheduledAt: new Date(),
    };
    appt.date = date;
    appt.time = time;
    appt.status = "Confirmed";
    await appt.save();
    await appt.populate("patient", "name phone email");

    await createNotification({
      userId: appt.patient._id,
      type: "APPOINTMENT_RESCHEDULED",
      title: "Appointment Rescheduled by Doctor",
      message: `${doctor.name} rescheduled your appointment to ${date} at ${time}.`,
      link: "/patient/appointments",
      relatedAppointment: appt._id,
    });

    res.json({ message: "Appointment rescheduled", appointment: appt });
  } catch (error) {
    res.status(500).json({ message: "Failed to reschedule appointment" });
  }
};

const updateRemarks = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor || !mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const { doctorRemarks, diagnosis } = req.body;
    const updated = await Appointment.findOneAndUpdate(
      { _id: req.params.id, doctor: doctor._id },
      {
        doctorRemarks: doctorRemarks?.trim() || "",
        diagnosis: diagnosis?.trim() || "",
      },
      { returnDocument: "after" }
    )
      .populate("patient", "name phone email")
      .populate("prescription");

    if (!updated) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    await createNotification({
      userId: updated.patient._id,
      type: "DOCTOR_REMARKS",
      title: "Doctor Consultation Remarks Updated",
      message: `${doctor.name} added consultation remarks for your ${updated.date} visit.`,
      link: "/patient/appointments",
      relatedAppointment: updated._id,
    });

    res.json({ message: "Consultation remarks saved", appointment: updated });
  } catch (error) {
    res.status(500).json({ message: "Failed to save remarks" });
  }
};

const getDoctorPatients = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor) return res.status(404).json({ message: "Doctor profile not found" });

    const appointments = await Appointment.find({ doctor: doctor._id })
      .populate("patient", "name phone email avatar profile")
      .sort({ date: -1 });

    const map = new Map();
    for (const appt of appointments) {
      if (!appt.patient) continue;
      const pid = appt.patient._id.toString();
      if (!map.has(pid)) {
        map.set(pid, {
          patient: appt.patient,
          totalVisits: 0,
          completedVisits: 0,
          lastVisit: appt.date,
          latestStatus: appt.status,
        });
      }
      const entry = map.get(pid);
      entry.totalVisits += 1;
      if (appt.status === "Completed") entry.completedVisits += 1;
    }

    res.json(Array.from(map.values()));
  } catch (error) {
    res.status(500).json({ message: "Failed to load patients" });
  }
};

const getDoctorPatientDetail = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    const { patientId } = req.params;
    if (!doctor || !mongoose.isValidObjectId(patientId)) {
      return res.status(404).json({ message: "Patient not found" });
    }

    // Strict authorization: doctor must have an appointment relationship with this patient
    const appointments = await Appointment.find({
      doctor: doctor._id,
      patient: patientId,
    })
      .populate("prescription")
      .sort({ date: -1 });

    if (!appointments.length) {
      return res.status(403).json({ message: "You are not authorized to access this patient's records" });
    }

    const [patient, prescriptions, medicalRecords] = await Promise.all([
      User.findById(patientId).select("name phone email avatar profile createdAt"),
      Prescription.find({ patient: patientId, doctor: doctor._id })
        .populate("appointment", "date time reason")
        .sort({ createdAt: -1 }),
      MedicalRecord.find({ patient: patientId }).sort({ createdAt: -1 }),
    ]);

    res.json({ patient, appointments, prescriptions, medicalRecords });
  } catch (error) {
    res.status(500).json({ message: "Failed to load patient details" });
  }
};

const getAvailability = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor) return res.status(404).json({ message: "Doctor profile not found" });
    res.json({
      consultationFee: doctor.consultationFee,
      availableSlots: doctor.availableSlots,
      availability: doctor.availability || {},
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to load availability" });
  }
};

const updateAvailability = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor) return res.status(404).json({ message: "Doctor profile not found" });

    const {
      workingDays,
      startTime,
      endTime,
      slotDuration,
      breakStart,
      breakEnd,
      holidays,
      consultationFee,
      customSlots,
    } = req.body;

    const validDays = Array.isArray(workingDays)
      ? workingDays.filter((d) => DAY_NAMES.includes(d))
      : doctor.availability?.workingDays || ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    if (!validDays.length) {
      return res.status(400).json({ message: "Select at least one working day" });
    }

    let nextSlots = doctor.availableSlots;
    if (Array.isArray(customSlots)) {
      if (!customSlots.every((s) => SLOT_REGEX.test(s))) {
        return res.status(400).json({ message: "Slots must follow format like 10:00 AM" });
      }
      nextSlots = [...new Set(customSlots)];
    } else if (startTime && endTime) {
      const generated = generateSlotsFromSchedule({
        startTime,
        endTime,
        slotDuration: slotDuration || 30,
        breakStart: breakStart || "",
        breakEnd: breakEnd || "",
      });
      if (!generated || !generated.length) {
        return res.status(400).json({ message: "Invalid working hours or break schedule" });
      }
      nextSlots = generated;
    }

    const nextHolidays = Array.isArray(holidays)
      ? [...new Set(holidays.filter((h) => /^\d{4}-\d{2}-\d{2}$/.test(h)))]
      : doctor.availability?.holidays || [];

    // Check conflicts with future active appointments
    const activeFuture = await Appointment.find({
      doctor: doctor._id,
      date: { $gte: todayISO() },
      status: { $in: Appointment.ACTIVE_STATUSES },
    });

    const conflicts = activeFuture.filter((appt) => {
      const day = getDayShortName(appt.date);
      return (
        !validDays.includes(day) ||
        nextHolidays.includes(appt.date) ||
        !nextSlots.includes(appt.time)
      );
    });

    if (conflicts.length > 0) {
      return res.status(409).json({
        message: `Cannot apply schedule: ${conflicts.length} active appointment(s) conflict with this change (e.g., ${conflicts[0].date} at ${conflicts[0].time}). Reschedule or cancel them first.`,
      });
    }

    if (consultationFee !== undefined) {
      const fee = Number(consultationFee);
      if (Number.isNaN(fee) || fee < 0) {
        return res.status(400).json({ message: "Consultation fee must be non-negative" });
      }
      doctor.consultationFee = fee;
    }

    doctor.availableSlots = nextSlots;
    doctor.availability = {
      workingDays: validDays,
      startTime: startTime || doctor.availability?.startTime || "09:00",
      endTime: endTime || doctor.availability?.endTime || "18:00",
      slotDuration: Number(slotDuration) || doctor.availability?.slotDuration || 30,
      breakStart: breakStart ?? doctor.availability?.breakStart ?? "",
      breakEnd: breakEnd ?? doctor.availability?.breakEnd ?? "",
      holidays: nextHolidays,
      blockedSlots: doctor.availability?.blockedSlots || [],
    };

    await doctor.save();
    res.json({
      message: "Schedule & availability updated",
      consultationFee: doctor.consultationFee,
      availableSlots: doctor.availableSlots,
      availability: doctor.availability,
    });
  } catch (error) {
    console.error("Update availability error:", error.message);
    res.status(500).json({ message: "Failed to update availability" });
  }
};

const blockSlot = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor) return res.status(404).json({ message: "Doctor profile not found" });

    const { date, time, reason } = req.body;
    if (!date || !time || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: "Valid date and time are required" });
    }

    const booked = await Appointment.exists({
      doctor: doctor._id,
      date,
      time,
      status: { $in: Appointment.ACTIVE_STATUSES },
    });
    if (booked) {
      return res.status(409).json({ message: "An active appointment already exists in this slot" });
    }

    const blocked = doctor.availability?.blockedSlots || [];
    if (!blocked.some((b) => b.date === date && b.time === time)) {
      blocked.push({ date, time, reason: reason?.trim() || "Blocked by doctor" });
    }
    doctor.availability = { ...doctor.availability, blockedSlots: blocked };
    await doctor.save();

    res.json({ message: "Time slot blocked", blockedSlots: doctor.availability.blockedSlots });
  } catch (error) {
    res.status(500).json({ message: "Failed to block slot" });
  }
};

const unblockSlot = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor) return res.status(404).json({ message: "Doctor profile not found" });

    const { date, time } = req.body;
    const blocked = (doctor.availability?.blockedSlots || []).filter(
      (b) => !(b.date === date && b.time === time)
    );
    doctor.availability = { ...doctor.availability, blockedSlots: blocked };
    await doctor.save();

    res.json({ message: "Time slot unblocked", blockedSlots: doctor.availability.blockedSlots });
  } catch (error) {
    res.status(500).json({ message: "Failed to unblock slot" });
  }
};

const getDoctorPrescriptions = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor) return res.status(404).json({ message: "Doctor profile not found" });

    const prescriptions = await Prescription.find({ doctor: doctor._id })
      .populate("patient", "name phone email profile")
      .populate("appointment", "date time status reason")
      .sort({ createdAt: -1 });

    res.json(prescriptions);
  } catch (error) {
    res.status(500).json({ message: "Failed to load prescriptions" });
  }
};

const savePrescription = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor) return res.status(404).json({ message: "Doctor profile not found" });

    const { appointmentId, diagnosis, remarks, medicines, advice, followUpDate } = req.body;
    if (!mongoose.isValidObjectId(appointmentId) || !diagnosis?.trim()) {
      return res.status(400).json({ message: "Appointment and diagnosis are required" });
    }

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      doctor: doctor._id,
    }).populate("patient", "name");

    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const cleanMeds = Array.isArray(medicines)
      ? medicines
          .filter((m) => m.name?.trim())
          .map((m) => ({
            name: m.name.trim(),
            dosage: m.dosage?.trim() || "As directed",
            frequency: m.frequency?.trim() || "Once daily",
            duration: m.duration?.trim() || "5 days",
            instructions: m.instructions?.trim() || "",
          }))
      : [];

    const prescription = await Prescription.findOneAndUpdate(
      { appointment: appointment._id },
      {
        appointment: appointment._id,
        patient: appointment.patient._id,
        doctor: doctor._id,
        diagnosis: diagnosis.trim(),
        remarks: remarks?.trim() || "",
        medicines: cleanMeds,
        advice: advice?.trim() || "",
        followUpDate: followUpDate || "",
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );

    appointment.prescription = prescription._id;
    appointment.diagnosis = diagnosis.trim();
    if (remarks) appointment.doctorRemarks = remarks.trim();
    if (["Pending", "Confirmed", "Upcoming"].includes(appointment.status)) {
      appointment.status = "Completed";
      appointment.paymentStatus = "Recorded";
    }
    await appointment.save();

    await createNotification({
      userId: appointment.patient._id,
      type: "PRESCRIPTION_ADDED",
      title: "New Prescription Available",
      message: `${doctor.name} issued a prescription for your ${appointment.date} consultation.`,
      link: "/patient/records",
      relatedAppointment: appointment._id,
    });

    res.status(201).json({ message: "Prescription saved", prescription });
  } catch (error) {
    console.error("Save prescription error:", error.message);
    res.status(500).json({ message: "Failed to save prescription" });
  }
};

const getDoctorReviews = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor) return res.status(404).json({ message: "Doctor profile not found" });

    const reviews = await Review.find({
      doctor: doctor._id,
      status: { $ne: "Hidden" },
    })
      .populate("patient", "name avatar")
      .populate("appointment", "date")
      .sort({ createdAt: -1 });

    res.json({
      averageRating: doctor.rating,
      totalReviews: reviews.length,
      reviews,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to load reviews" });
  }
};

const reportReview = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor || !mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Review not found" });
    }

    const reason = req.body?.reason?.trim() || "Flagged by doctor for review";
    const review = await Review.findOne({ _id: req.params.id, doctor: doctor._id });
    if (!review) return res.status(404).json({ message: "Review not found" });

    review.status = "Reported";
    review.reportReason = reason;
    review.auditTrail.push({
      action: "REPORTED",
      by: req.user.id,
      role: "doctor",
      note: reason,
    });
    await review.save();

    await notifyAdmins({
      type: "SYSTEM",
      title: "Review Flagged for Moderation",
      message: `${doctor.name} reported a patient review: ${reason}`,
      link: "/admin/reviews",
    });

    res.json({ message: "Review reported to admin for moderation", review });
  } catch (error) {
    res.status(500).json({ message: "Failed to report review" });
  }
};

const getDoctorEarnings = async (req, res) => {
  try {
    const doctor = await findDoctorForUser(req.user.id);
    if (!doctor) return res.status(404).json({ message: "Doctor profile not found" });

    const appointments = await Appointment.find({ doctor: doctor._id }).sort({ date: 1 });
    const completed = appointments.filter((a) => a.status === "Completed");
    const today = todayISO();
    const currentMonth = today.slice(0, 7);

    const feeOf = (a) => (a.consultationFee > 0 ? a.consultationFee : doctor.consultationFee || 0);
    const totalRevenue = completed.reduce((s, a) => s + feeOf(a), 0);
    const todayRevenue = completed.filter((a) => a.date === today).reduce((s, a) => s + feeOf(a), 0);
    const monthRevenue = completed
      .filter((a) => a.date.startsWith(currentMonth))
      .reduce((s, a) => s + feeOf(a), 0);

    const byMonth = {};
    for (const a of completed) {
      const m = a.date.slice(0, 7);
      if (!byMonth[m]) byMonth[m] = { month: m, consultations: 0, revenue: 0 };
      byMonth[m].consultations += 1;
      byMonth[m].revenue += feeOf(a);
    }

    const byDay = {};
    for (const a of completed) {
      if (!byDay[a.date]) byDay[a.date] = { date: a.date, consultations: 0, revenue: 0 };
      byDay[a.date].consultations += 1;
      byDay[a.date].revenue += feeOf(a);
    }

    res.json({
      summary: {
        totalCompleted: completed.length,
        totalRevenue,
        todayRevenue,
        monthRevenue,
        totalAppointments: appointments.length,
        cancelledCount: appointments.filter((a) => ["Cancelled", "Rejected"].includes(a.status)).length,
        estimatedNote: "Calculated from recorded completed consultations and booked fee snapshots.",
      },
      monthly: Object.values(byMonth).slice(-6),
      daily: Object.values(byDay).slice(-14),
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to load earnings" });
  }
};

module.exports = {
  getDoctorDashboard,
  getDoctorOwnProfile,
  updateDoctorOwnProfile,
  getDoctorAppointments,
  acceptAppointment,
  rejectAppointment,
  completeAppointment,
  cancelDoctorAppointment,
  rescheduleDoctorAppointment,
  updateRemarks,
  getDoctorPatients,
  getDoctorPatientDetail,
  getAvailability,
  updateAvailability,
  blockSlot,
  unblockSlot,
  getDoctorPrescriptions,
  savePrescription,
  getDoctorReviews,
  reportReview,
  getDoctorEarnings,
};
