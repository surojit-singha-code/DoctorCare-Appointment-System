const router = require("express").Router();
const protect = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const User = require("../models/User");

router.use(protect, role("user"));
router.get("/", async (req, res) => res.json((await User.findById(req.user.id))?.profile || {}));
router.put("/", async (req, res) => {
  const { age, height, weight, bloodGroup, address } = req.body;
  if ([age, height, weight].some((n) => n && !(Number(n) > 0 && Number(n) < 500))) {
    return res.status(400).json({ message: "Enter valid numbers" });
  }
  const user = await User.findByIdAndUpdate(req.user.id, { profile: { age: age || null, height: height || null, weight: weight || null, bloodGroup, address } }, { returnDocument: "after" });
  res.json(user.profile);
});
router.delete("/", async (req, res) => {
  await User.findByIdAndUpdate(req.user.id, { $unset: { profile: 1 } });
  res.json({});
});

module.exports = router;
