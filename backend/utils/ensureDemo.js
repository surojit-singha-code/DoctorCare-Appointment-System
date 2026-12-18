const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Doctor = require("../models/Doctor");
const Specialization = require("../models/Specialization");
const PlatformSetting = require("../models/PlatformSetting");
const Appointment = require("../models/Appointment");
const SAMPLE_DOCTORS = require("../constants/sampleDoctors");

const DEFAULT_SPECIALIZATIONS = [
  { name: "Cardiologist", description: "Heart and cardiovascular care" },
  { name: "Dermatologist", description: "Skin, hair, and nail care" },
  { name: "Neurologist", description: "Brain, spine, and nervous system care" },
  { name: "Pediatrician", description: "Child and adolescent healthcare" },
  { name: "Orthopedic", description: "Bone, joint, and musculoskeletal care" },
  { name: "General Physician", description: "Primary care and internal medicine" },
  { name: "Gynecologist", description: "Women's reproductive health" },
  { name: "ENT Specialist", description: "Ear, nose, and throat care" },
];

async function migrateAppointmentIndex() {
  try {
    const indexes = await Appointment.collection.indexes();
    const legacy = indexes.find(
      (idx) =>
        idx.key &&
        idx.key.doctor === 1 &&
        idx.key.date === 1 &&
        idx.key.time === 1 &&
        idx.unique &&
        idx.partialFilterExpression?.status === "Upcoming"
    );
    if (legacy) {
      await Appointment.collection.dropIndex(legacy.name);
      await Appointment.syncIndexes();
      console.log("Migrated Appointment active-slot unique index safely");
    } else {
      await Appointment.createIndexes();
    }
  } catch (err) {
    console.error("Appointment index migration notice:", err.message);
  }
}

async function ensureBaseMetadata() {
  // Backfill safe defaults on legacy doctor documents without overwriting existing values
  await Doctor.updateMany({ isActive: { $exists: false } }, { $set: { isActive: true } });
  await Doctor.updateMany({ approvalStatus: { $exists: false } }, { $set: { approvalStatus: "Approved" } });

  const doctorSpecs = await Doctor.distinct("specialization");
  const allNames = new Map();
  DEFAULT_SPECIALIZATIONS.forEach((s) => allNames.set(s.name, s.description));
  doctorSpecs.forEach((name) => {
    if (name && !allNames.has(name)) allNames.set(name, "");
  });

  for (const [name, description] of allNames.entries()) {
    await Specialization.updateOne(
      { name },
      { $setOnInsert: { name, description, isActive: true } },
      { upsert: true }
    );
  }

  await PlatformSetting.updateOne(
    { key: "global" },
    { $setOnInsert: { key: "global" } },
    { upsert: true }
  );
}

// Creates the demo logins and sample doctors if missing. Never deletes or resets existing user data.
async function ensureDemoAccounts() {
  for (const doc of SAMPLE_DOCTORS) {
    await Doctor.updateOne({ name: doc.name }, { $setOnInsert: doc }, { upsert: true });
  }

  const demo = [
    ["Demo Patient", "patient@demo.com", "Patient@123", "user"],
    ["Dr. Amit Sharma", "doctor@demo.com", "Doctor@123", "doctor"],
    ["Demo Admin", "admin@demo.com", "Admin@123", "admin"],
  ];

  for (const [name, email, password, role] of demo) {
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        name,
        email,
        role,
        phone: "9000000000",
        password: await bcrypt.hash(password, 10),
        isActive: true,
      });
    }
    if (role === "doctor" && !(await Doctor.exists({ user: user._id }))) {
      const linked = await Doctor.findOneAndUpdate(
        { name, user: null },
        { user: user._id, email }
      );
      if (!linked) {
        await Doctor.create({
          user: user._id,
          name,
          email,
          phone: "9000000000",
          specialization: "Cardiologist",
          qualification: "MBBS, MD Cardiology",
          experience: 10,
          hospital: "Apollo Hospital",
          location: "Kolkata",
          consultationFee: 800,
          bio: "Senior interventional cardiologist specializing in preventive cardiology, heart failure management, and echocardiography.",
          languages: ["English", "Hindi", "Bengali"],
          availableSlots: ["10:00 AM", "11:00 AM", "4:00 PM"],
          approvalStatus: "Approved",
          isActive: true,
        });
      }
    }
  }
}

module.exports = async () => {
  await migrateAppointmentIndex();
  await ensureBaseMetadata();
  if (process.env.SEED_DEMO === "true") {
    await ensureDemoAccounts();
  }
};

module.exports.migrateAppointmentIndex = migrateAppointmentIndex;
module.exports.ensureBaseMetadata = ensureBaseMetadata;
module.exports.ensureDemoAccounts = ensureDemoAccounts;
