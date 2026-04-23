const jwt = require("jsonwebtoken");
const { validationResult } = require("express-validator");
const User = require("../models/User");

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;

const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
};

// ─── REGISTER ─────────────────────────────────────────────────────────────────
const register = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { username, email, password } = req.body;

    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      const field = existingUser.email === email ? "Email" : "Username";
      return res.status(409).json({ error: `${field} already in use.` });
    }

    const user = await User.create({ username, email, password });
    const token = generateToken(user);

    res.status(201).json({
      message: "Account created successfully",
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    res.status(500).json({ error: "Registration failed. Please try again." });
  }
};

// ─── LOGIN ────────────────────────────────────────────────────────────────────
const login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;
    const ip = req.ip || req.headers["x-forwarded-for"] || "unknown";
    const userAgent = req.headers["user-agent"] || "unknown";

    const user = await User.findOne({ email }).select(
      "+password +failedLoginAttempts +accountLockedUntil +loginHistory"
    );

    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    // ─── Account Lock Check ────────────────────────────────────────────────
    if (user.isAccountLocked()) {
      const remaining = Math.ceil(
        (user.accountLockedUntil - Date.now()) / 60000
      );
      return res.status(423).json({
        error: `Account temporarily locked. Try again in ${remaining} minute(s).`,
        lockedUntil: user.accountLockedUntil,
      });
    }

    const isPasswordCorrect = await user.comparePassword(password);

    if (!isPasswordCorrect) {
      // Increment failed attempts
      user.failedLoginAttempts += 1;
      user.loginHistory.push({ timestamp: new Date(), ip, userAgent, status: "failed" });

      if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
        user.accountLockedUntil = new Date(
          Date.now() + LOCK_DURATION_MINUTES * 60 * 1000
        );
        await user.save();
        return res.status(423).json({
          error: `Too many failed attempts. Account locked for ${LOCK_DURATION_MINUTES} minutes.`,
        });
      }

      await user.save();
      return res.status(401).json({
        error: `Invalid credentials. ${MAX_FAILED_ATTEMPTS - user.failedLoginAttempts} attempt(s) remaining.`,
      });
    }

    // ─── Successful Login ──────────────────────────────────────────────────
    user.failedLoginAttempts = 0;
    user.accountLockedUntil = undefined;
    user.lastLogin = new Date();
    user.loginHistory.push({ timestamp: new Date(), ip, userAgent, status: "success" });
    if (user.loginHistory.length > 20) user.loginHistory.shift(); // keep last 20
    await user.save();

    const token = generateToken(user);

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        lastLogin: user.lastLogin,
      },
    });
  } catch (err) {
    res.status(500).json({ error: "Login failed. Please try again." });
  }
};

// ─── GET CURRENT USER ──────────────────────────────────────────────────────────
const getMe = async (req, res) => {
  res.json({ user: req.user });
};

// ─── LOGOUT (client-side token removal, server logs it) ───────────────────────
const logout = async (req, res) => {
  res.json({ message: "Logged out successfully." });
};

module.exports = { register, login, getMe, logout };
