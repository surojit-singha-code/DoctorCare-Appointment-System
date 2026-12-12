const Notification = require("../models/Notification");
const User = require("../models/User");

async function createNotification({ userId, type = "SYSTEM", title, message, link = "", relatedAppointment = null }) {
  if (!userId) return null;
  try {
    return await Notification.create({
      user: userId,
      type,
      title,
      message,
      link,
      relatedAppointment,
    });
  } catch (err) {
    console.error("Notification error:", err.message);
    return null;
  }
}

async function notifyAdmins({ type = "SYSTEM", title, message, link = "", relatedAppointment = null }) {
  try {
    const admins = await User.find({ role: "admin", isActive: { $ne: false } }).select("_id");
    if (!admins.length) return;
    await Notification.insertMany(
      admins.map((a) => ({
        user: a._id,
        type,
        title,
        message,
        link,
        relatedAppointment,
      }))
    );
  } catch (err) {
    console.error("Notify admins error:", err.message);
  }
}

module.exports = { createNotification, notifyAdmins };
