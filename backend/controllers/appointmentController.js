const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");

const todayISO = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10); // IST

const isPast = (date, time) => {
  const [, h, m, p] = /(\d+):(\d+) (AM|PM)/.exec(time) || [];
  if (!p) return false;
  const hour = String((h % 12) + (p === "PM" ? 12 : 0)).padStart(2, "0");
  return new Date(`${date}T${hour}:${m}:00+05:30`) < new Date();
};

const createAppointment = async (req, res) => {
  try {
    const { doctor, date, time, reason } = req.body;

    if (!doctor || !date || !time) {
      return res
        .status(400)
        .json({ message: "Doctor, date and time are required" });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayISO()) {
      return res.status(400).json({ message: "Please choose today or a future date" });
    }

    if (!mongoose.isValidObjectId(doctor) || !(await Doctor.exists({ _id: doctor }))) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    const { availableSlots } = await Doctor.findById(doctor);
    if (!availableSlots.includes(time) || isPast(date, time)) {
      return res.status(400).json({ message: "This time slot is not available" });
    }

    const slotTaken = await Appointment.exists({
      doctor,
      date,
      time,
      status: { $ne: "Cancelled" },
    });

    if (slotTaken) {
      return res.status(409).json({
        message: "This time slot is already booked. Please choose another slot.",
      });
    }

    const appointment = await Appointment.create({
      patient: req.user.id,
      doctor,
      date,
      time,
      reason: reason?.trim() || "",
    });

    await appointment.populate("doctor");

    res.status(201).json({
      message: "Appointment booked successfully",
      appointment,
    });
  } catch (error) {
    if (error.code === 11000) {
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
      .sort({ date: -1, createdAt: -1 });

    res.json(appointments);
  } catch (error) {
    console.error("Get appointments error:", error.message);
    res.status(500).json({ message: "Could not load appointments" });
  }
};

// Booked slots for one doctor on one date, so the booking form can disable them.
const getBookedSlots = async (req, res) => {
  try {
    const { doctorId, date } = req.query;

    if (!mongoose.isValidObjectId(doctorId) || !date) {
      return res.json([]);
    }

    const booked = await Appointment.find({
      doctor: doctorId,
      date,
      status: { $ne: "Cancelled" },
    }).select("time -_id");

    res.json(booked.map((item) => item.time));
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

    const appointment = await Appointment.findOneAndUpdate(
      { _id: req.params.id, patient: req.user.id, status: "Upcoming" },
      { status: "Cancelled" },
      { returnDocument: "after" }
    ).populate("doctor");

    if (!appointment) {
      return res
        .status(404)
        .json({ message: "Upcoming appointment not found" });
    }

    res.json({ message: "Appointment cancelled", appointment });
  } catch (error) {
    console.error("Cancel appointment error:", error.message);
    res.status(500).json({ message: "Could not cancel the appointment" });
  }
};

const getDoctorAppointments = async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user.id });
  if (!doctor) return res.status(404).json({ message: "No doctor profile linked" });
  const appointments = await Appointment.find({ doctor: doctor._id })
    .populate("patient", "name phone email")
    .sort({ date: 1 });
  res.json({ doctor, appointments });
};

const setStatus = async (req, res) => {
  const { status } = req.body;
  if (!mongoose.isValidObjectId(req.params.id) || !["Completed", "Cancelled"].includes(status)) {
    return res.status(400).json({ message: "Invalid request" });
  }
  const doctor = await Doctor.findOne({ user: req.user.id });
  const updated = await Appointment.findOneAndUpdate(
    { _id: req.params.id, doctor: doctor?._id, status: "Upcoming" },
    { status },
    { returnDocument: "after" }
  );
  if (!updated) return res.status(404).json({ message: "Upcoming appointment not found" });
  res.json(updated);
};

module.exports = {
  getDoctorAppointments,
  setStatus,
  createAppointment,
  getMyAppointments,
  getBookedSlots,
  cancelAppointment,
};
