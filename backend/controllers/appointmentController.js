const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const { runInTransaction } = require("../utils/dbTransaction");
const { createNotification, notifyAdmins } = require("../utils/notifications");
const { getDoctorDateAvailability, isPastSlot, todayISO } = require("../utils/slots");

const createAppointment = async (req, res) => {
  try {
    const { doctor, date, time, reason, symptoms, medicalNotes } = req.body;

    if (!doctor || !date || !time) {
      return res.status(400).json({ message: "Doctor, date and time are required" });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayISO()) {
      return res.status(400).json({ message: "Please choose today or a future date" });
    }

    if (!mongoose.isValidObjectId(doctor)) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    const doctorDoc = await Doctor.findOne({
      _id: doctor,
      isActive: { $ne: false },
      isDeleted: { $ne: true },
      approvalStatus: { $nin: ["Pending", "Rejected"] },
    });

    if (!doctorDoc) {
      return res.status(404).json({ message: "Doctor is currently unavailable or not found" });
    }

    const dateAv = getDoctorDateAvailability(doctorDoc, date);
    if (!dateAv.isAvailableOnDate) {
      return res.status(400).json({ message: dateAv.reason || "Doctor is not available on this date" });
    }

    if (
      !dateAv.slots.includes(time) ||
      dateAv.blockedSlots.includes(time) ||
      isPastSlot(date, time)
    ) {
      return res.status(400).json({ message: "This time slot is not available" });
    }

    const appointment = await runInTransaction(async (session) => {
      const slotTaken = await Appointment.exists({
        doctor,
        date,
        time,
        status: { $in: Appointment.ACTIVE_STATUSES },
      }).session(session);

      if (slotTaken) {
        const conflict = new Error("This time slot is already booked. Please choose another slot.");
        conflict.statusCode = 409;
        throw conflict;
      }

      const [created] = await Appointment.create(
        [
          {
            patient: req.user.id,
            doctor,
            date,
            time,
            reason: reason?.trim() || "",
            symptoms: symptoms?.trim() || "",
            medicalNotes: medicalNotes?.trim() || "",
            consultationFee: doctorDoc.consultationFee || 0,
            status: "Pending",
          },
        ],
        session ? { session } : {}
      );

      return created;
    });

    await appointment.populate("doctor");

    // Fire notifications asynchronously
    await Promise.all([
      createNotification({
        userId: req.user.id,
        type: "APPOINTMENT_BOOKED",
        title: "Appointment Requested",
        message: `Your appointment with ${doctorDoc.name} on ${date} at ${time} is pending confirmation.`,
        link: "/patient/appointments",
        relatedAppointment: appointment._id,
      }),
      doctorDoc.user
        ? createNotification({
            userId: doctorDoc.user,
            type: "APPOINTMENT_BOOKED",
            title: "New Appointment Request",
            message: `${req.user.name} requested an appointment on ${date} at ${time}.`,
            link: "/doctor/appointments",
            relatedAppointment: appointment._id,
          })
        : Promise.resolve(),
      notifyAdmins({
        type: "APPOINTMENT_BOOKED",
        title: "New Appointment Booked",
        message: `${req.user.name} booked ${doctorDoc.name} on ${date} at ${time}.`,
        link: "/admin/appointments",
        relatedAppointment: appointment._id,
      }),
    ]);

    res.status(201).json({
      message: "Appointment booked successfully",
      appointment,
    });
  } catch (error) {
    if (error.statusCode === 409 || error.code === 11000) {
      return res.status(409).json({
        message: "This time slot is already booked. Please choose another slot.",
      });
    }
    console.error("Create appointment error:", error.message);
    res.status(500).json({ message: "Could not book the appointment" });
  }
};

const getMyAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.find({ patient: req.user.id })
      .populate("doctor")
      .populate("prescription")
      .populate("review")
      .sort({ date: -1, createdAt: -1 });

    res.json(appointments);
  } catch (error) {
    console.error("Get appointments error:", error.message);
    res.status(500).json({ message: "Could not load appointments" });
  }
};

const getAppointmentById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const appointment = await Appointment.findById(req.params.id)
      .populate("doctor")
      .populate("patient", "name email phone profile avatar")
      .populate("prescription")
      .populate("review");

    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const isOwner = appointment.patient?._id?.toString() === req.user.id;
    const isDoctorOwner = appointment.doctor?.user?.toString() === req.user.id;
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isDoctorOwner && !isAdmin) {
      return res.status(403).json({ message: "Not authorized to view this appointment" });
    }

    res.json(appointment);
  } catch (error) {
    console.error("Get appointment error:", error.message);
    res.status(500).json({ message: "Could not load appointment details" });
  }
};

const getBookedSlots = async (req, res) => {
  try {
    const { doctorId, date } = req.query;

    if (!mongoose.isValidObjectId(doctorId) || !date) {
      return res.json([]);
    }

    const [booked, doctorDoc] = await Promise.all([
      Appointment.find({
        doctor: doctorId,
        date,
        status: { $in: Appointment.ACTIVE_STATUSES },
      }).select("time -_id"),
      Doctor.findById(doctorId).select("availability availableSlots"),
    ]);

    const bookedTimes = booked.map((item) => item.time);
    if (!doctorDoc) return res.json(bookedTimes);

    const dateAv = getDoctorDateAvailability(doctorDoc, date);
    if (!dateAv.isAvailableOnDate) {
      return res.json(doctorDoc.availableSlots || bookedTimes);
    }

    const past = (doctorDoc.availableSlots || []).filter((s) => isPastSlot(date, s));
    res.json([...new Set([...bookedTimes, ...dateAv.blockedSlots, ...past])]);
  } catch (error) {
    console.error("Booked slots error:", error.message);
    res.status(500).json({ message: "Could not load booked slots" });
  }
};

const cancelAppointment = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const cancellationReason = req.body?.reason?.trim() || req.body?.cancellationReason?.trim() || "";

    const appointment = await Appointment.findOneAndUpdate(
      {
        _id: req.params.id,
        patient: req.user.id,
        status: { $in: Appointment.ACTIVE_STATUSES },
      },
      {
        status: "Cancelled",
        cancellationReason,
        cancelledBy: "patient",
      },
      { returnDocument: "after" }
    )
      .populate("doctor")
      .populate("prescription")
      .populate("review");

    if (!appointment) {
      return res.status(404).json({ message: "Active appointment not found" });
    }

    await Promise.all([
      createNotification({
        userId: req.user.id,
        type: "APPOINTMENT_CANCELLED",
        title: "Appointment Cancelled",
        message: `Your appointment with ${appointment.doctor?.name || "doctor"} on ${appointment.date} at ${appointment.time} was cancelled.`,
        link: "/patient/appointments",
        relatedAppointment: appointment._id,
      }),
      appointment.doctor?.user
        ? createNotification({
            userId: appointment.doctor.user,
            type: "APPOINTMENT_CANCELLED",
            title: "Appointment Cancelled by Patient",
            message: `${req.user.name} cancelled the appointment on ${appointment.date} at ${appointment.time}.`,
            link: "/doctor/appointments",
            relatedAppointment: appointment._id,
          })
        : Promise.resolve(),
      notifyAdmins({
        type: "APPOINTMENT_CANCELLED",
        title: "Appointment Cancelled",
        message: `${req.user.name} cancelled appointment with ${appointment.doctor?.name} (${appointment.date} ${appointment.time}).`,
        link: "/admin/appointments",
        relatedAppointment: appointment._id,
      }),
    ]);

    res.json({ message: "Appointment cancelled", appointment });
  } catch (error) {
    console.error("Cancel appointment error:", error.message);
    res.status(500).json({ message: "Could not cancel the appointment" });
  }
};

const rescheduleAppointment = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const { date, time } = req.body;
    if (!date || !time || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayISO()) {
      return res.status(400).json({ message: "Please select a valid future date and time slot" });
    }

    const existing = await Appointment.findOne({
      _id: req.params.id,
      patient: req.user.id,
      status: { $in: Appointment.ACTIVE_STATUSES },
    });

    if (!existing) {
      return res.status(404).json({ message: "Active appointment not found" });
    }

    const doctorDoc = await Doctor.findOne({
      _id: existing.doctor,
      isActive: { $ne: false },
      isDeleted: { $ne: true },
      approvalStatus: { $nin: ["Pending", "Rejected"] },
    });

    if (!doctorDoc) {
      return res.status(404).json({ message: "Doctor is currently unavailable" });
    }

    const dateAv = getDoctorDateAvailability(doctorDoc, date);
    if (!dateAv.isAvailableOnDate) {
      return res.status(400).json({ message: dateAv.reason || "Doctor is not available on this date" });
    }

    if (
      !dateAv.slots.includes(time) ||
      dateAv.blockedSlots.includes(time) ||
      isPastSlot(date, time)
    ) {
      return res.status(400).json({ message: "This time slot is not available" });
    }

    const conflict = await Appointment.exists({
      _id: { $ne: existing._id },
      doctor: existing.doctor,
      date,
      time,
      status: { $in: Appointment.ACTIVE_STATUSES },
    });

    if (conflict) {
      return res.status(409).json({ message: "This time slot is already booked. Please choose another slot." });
    }

    existing.rescheduledFrom = {
      date: existing.date,
      time: existing.time,
      rescheduledBy: "patient",
      rescheduledAt: new Date(),
    };
    existing.date = date;
    existing.time = time;
    existing.status = "Pending";
    await existing.save();

    await existing.populate(["doctor", "prescription", "review"]);

    await Promise.all([
      createNotification({
        userId: req.user.id,
        type: "APPOINTMENT_RESCHEDULED",
        title: "Appointment Rescheduled",
        message: `Your appointment with ${doctorDoc.name} was rescheduled to ${date} at ${time}.`,
        link: "/patient/appointments",
        relatedAppointment: existing._id,
      }),
      doctorDoc.user
        ? createNotification({
            userId: doctorDoc.user,
            type: "APPOINTMENT_RESCHEDULED",
            title: "Rescheduling Request",
            message: `${req.user.name} rescheduled their appointment to ${date} at ${time}.`,
            link: "/doctor/appointments",
            relatedAppointment: existing._id,
          })
        : Promise.resolve(),
    ]);

    res.json({ message: "Appointment rescheduled", appointment: existing });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "This time slot is already booked." });
    }
    console.error("Reschedule error:", error.message);
    res.status(500).json({ message: "Could not reschedule appointment" });
  }
};

module.exports = {
  createAppointment,
  getMyAppointments,
  getAppointmentById,
  getBookedSlots,
  cancelAppointment,
  rescheduleAppointment,
};
