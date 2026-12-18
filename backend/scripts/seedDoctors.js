const mongoose = require("mongoose");
require("dotenv").config({ path: require("path").join(__dirname, "../.env") });

const Doctor = require("../models/Doctor");
const doctors = require("../constants/sampleDoctors");

const seedDoctors = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully");

    for (const doctor of doctors) {
      await Doctor.updateOne({ name: doctor.name }, { $setOnInsert: doctor }, { upsert: true });
    }

    console.log("Doctors added successfully!");
    console.log(`${doctors.length} doctors ensured.`);

    process.exit(0);
  } catch (error) {
    console.error("Error adding doctors:", error.message);
    process.exit(1);
  }
};

seedDoctors();
