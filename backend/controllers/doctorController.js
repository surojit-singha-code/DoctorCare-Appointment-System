const mongoose = require("mongoose");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const Review = require("../models/Review");
const { getDoctorDateAvailability, isPastSlot, todayISO } = require("../utils/slots");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getDoctors = async (req, res) => {
  try {
    const {
      search,
      specialization,
      minExperience,
      maxFee,
      availableDay,
      sortBy,
    } = req.query;

    const filter = {
      isActive: { $ne: false },
      isDeleted: { $ne: true },
      approvalStatus: { $nin: ["Pending", "Rejected"] },
    };

    if (search) {
      const pattern = new RegExp(escapeRegex(String(search).trim()), "i");
      filter.$or = [
        { name: pattern },
        { specialization: pattern },
        { hospital: pattern },
        { location: pattern },
      ];
    }

    if (specialization) {
      filter.specialization = new RegExp(`^${escapeRegex(String(specialization).trim())}$`, "i");
    }

    if (minExperience !== undefined && minExperience !== "") {
      filter.experience = { $gte: Number(minExperience) || 0 };
    }

    if (maxFee !== undefined && maxFee !== "") {
      filter.consultationFee = { $lte: Number(maxFee) || 100000 };
    }

    if (availableDay) {
      filter["availability.workingDays"] = String(availableDay).trim();
    }

    let sort = { rating: -1, createdAt: -1 };
    if (sortBy === "experience") sort = { experience: -1, rating: -1 };
    else if (sortBy === "fee_asc") sort = { consultationFee: 1, rating: -1 };
    else if (sortBy === "fee_desc") sort = { consultationFee: -1, rating: -1 };
    else if (sortBy === "newest") sort = { createdAt: -1 };

    const doctors = await Doctor.find(filter).sort(sort);
    res.json(doctors);
  } catch (error) {
    console.error("Get doctors error:", error.message);
    res.status(500).json({ message: "Failed to fetch doctors" });
  }
};

const getDoctorById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    const doctor = await Doctor.findOne({
      _id: req.params.id,
      isDeleted: { $ne: true },
      isActive: { $ne: false },
      approvalStatus: { $nin: ["Pending", "Rejected"] },
    });

    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    const reviews = await Review.find({
      doctor: doctor._id,
      status: "Published",
    })
      .populate("patient", "name avatar")
      .sort({ createdAt: -1 })
      .limit(20);

    const obj = doctor.toObject();
    obj.reviews = reviews;
    res.json(obj);
  } catch (error) {
    console.error("Get doctor error:", error.message);
    res.status(500).json({ message: "Failed to fetch doctor" });
  }
};

const getDoctorSlotsForDate = async (req, res) => {
  try {
    const { id } = req.params;
    const { date } = req.query;

    if (!mongoose.isValidObjectId(id) || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: "Valid doctor ID and date (YYYY-MM-DD) are required" });
    }

    if (date < todayISO()) {
      return res.json({
        isAvailableOnDate: false,
        reason: "Cannot book appointments in the past",
        slots: [],
        bookedSlots: [],
        blockedSlots: [],
        unavailableSlots: [],
      });
    }

    const doctor = await Doctor.findOne({
      _id: id,
      isDeleted: { $ne: true },
      isActive: { $ne: false },
      approvalStatus: { $nin: ["Pending", "Rejected"] },
    });

    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    const dateAv = getDoctorDateAvailability(doctor, date);
    const booked = await Appointment.find({
      doctor: id,
      date,
      status: { $in: Appointment.ACTIVE_STATUSES },
    }).select("time -_id");

    const bookedSlots = booked.map((b) => b.time);
    const pastSlots = dateAv.slots.filter((slot) => isPastSlot(date, slot));
    const unavailableSlots = [...new Set([...bookedSlots, ...dateAv.blockedSlots, ...pastSlots])];

    res.json({
      isAvailableOnDate: dateAv.isAvailableOnDate,
      reason: dateAv.reason,
      slots: dateAv.slots,
      bookedSlots,
      blockedSlots: dateAv.blockedSlots,
      pastSlots,
      unavailableSlots,
    });
  } catch (error) {
    console.error("Doctor slots error:", error.message);
    res.status(500).json({ message: "Failed to check doctor availability" });
  }
};

module.exports = { getDoctors, getDoctorById, getDoctorSlotsForDate };
