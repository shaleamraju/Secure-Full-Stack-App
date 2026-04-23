const mongoose = require("mongoose");

const activityLogSchema = new mongoose.Schema(
  {
    // ─── Request Info ──────────────────────────────────────────────────────
    method: {
      type: String,
      enum: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    },
    endpoint: { type: String },
    statusCode: { type: Number },
    responseTime: { type: Number }, // ms

    // ─── User/Auth Info ────────────────────────────────────────────────────
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    username: { type: String, default: "anonymous" },
    ip: { type: String },
    userAgent: { type: String },

    // ─── Security Metadata ─────────────────────────────────────────────────
    eventType: {
      type: String,
      enum: [
        "auth_login_success",
        "auth_login_failed",
        "auth_register",
        "auth_logout",
        "auth_token_invalid",
        "api_access",
        "unauthorized_access",
        "rate_limit_hit",
        "injection_attempt",
        "suspicious_activity",
      ],
      default: "api_access",
    },
    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "low",
    },
    details: { type: String },
    isFlagged: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// ─── Index for fast querying ───────────────────────────────────────────────────
activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ eventType: 1 });
activityLogSchema.index({ ip: 1 });
activityLogSchema.index({ userId: 1 });
activityLogSchema.index({ isFlagged: 1 });

module.exports = mongoose.model("ActivityLog", activityLogSchema);
