const express = require("express");
const User = require("../models/User");
const { protect, restrictTo } = require("../middleware/auth");

const router = express.Router();

router.use(protect);

// Get all users (admin only)
router.get("/", restrictTo("admin"), async (req, res) => {
  try {
    const users = await User.find().select("-password -loginHistory").lean();
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch users." });
  }
});

// Get user login history (own or admin)
router.get("/:id/login-history", async (req, res) => {
  try {
    if (req.params.id !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ error: "Access denied." });
    }
    const user = await User.findById(req.params.id).select("loginHistory username");
    if (!user) return res.status(404).json({ error: "User not found." });
    res.json({ username: user.username, loginHistory: user.loginHistory });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch login history." });
  }
});

module.exports = router;
