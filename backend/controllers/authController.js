const bcrypt = require("bcryptjs");
const generateToken = require("../utils/generateToken");
const User = require("../models/User");
const Doctor = require("../models/Doctor");
const PlatformSetting = require("../models/PlatformSetting");

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  language: user.language,
  role: user.role,
  avatar: user.avatar || "",
  isActive: user.isActive !== false,
  profile: user.profile || {},
  settings: user.settings || { emailNotifications: true, smsNotifications: false },
});

const registerUser = async (req, res) => {
  try {
    const settings = await PlatformSetting.findOne({ key: "global" });
    if (settings && settings.allowNewRegistrations === false) {
      return res.status(403).json({ message: "New registrations are currently disabled by administrator." });
    }

    const { name, email, phone, password, language } = req.body;

    if (!name?.trim() || !email?.trim() || !phone?.trim() || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists with this email" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      password: hashedPassword,
      language: language || "English",
      role: "user",
      isActive: true,
    });

    res.status(201).json({
      message: "Registration successful",
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Register Error:", error.message);
    res.status(500).json({ message: "Server error during registration" });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (user.isActive === false) {
      return res.status(403).json({ message: "Your account has been deactivated. Contact support." });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (user.role === "doctor") {
      const doctorDoc = await Doctor.findOne({ user: user._id });
      if (doctorDoc?.isDeleted) {
        return res.status(403).json({ message: "This doctor account has been removed." });
      }
    }

    const token = generateToken(user);

    res.status(200).json({
      message: "Login successful",
      token,
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Login Error:", error.message);
    res.status(500).json({ message: "Server error during login" });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    let doctorProfile = null;
    if (user.role === "doctor") {
      doctorProfile = await Doctor.findOne({ user: user._id });
    }

    res.json({ user: formatUser(user), doctorProfile });
  } catch (error) {
    console.error("GetMe Error:", error.message);
    res.status(500).json({ message: "Failed to load account" });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current and new password are required" });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters" });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const ok = await bcrypt.compare(currentPassword, user.password);
    if (!ok) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: "Password updated successfully" });
  } catch (error) {
    console.error("Change password error:", error.message);
    res.status(500).json({ message: "Failed to update password" });
  }
};

const updateSettings = async (req, res) => {
  try {
    const { language, emailNotifications, smsNotifications } = req.body;
    const update = {};
    if (language) update.language = language;
    if (typeof emailNotifications === "boolean") {
      update["settings.emailNotifications"] = emailNotifications;
    }
    if (typeof smsNotifications === "boolean") {
      update["settings.smsNotifications"] = smsNotifications;
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: update },
      { returnDocument: "after", runValidators: true }
    ).select("-password");

    res.json({ message: "Settings updated", user: formatUser(user) });
  } catch (error) {
    console.error("Update settings error:", error.message);
    res.status(400).json({ message: error.message || "Failed to update settings" });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  changePassword,
  updateSettings,
};
