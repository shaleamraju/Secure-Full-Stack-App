const ActivityLog = require("../models/ActivityLog");

// ─── Get all logs (paginated) ──────────────────────────────────────────────────
const getLogs = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.eventType) filter.eventType = req.query.eventType;
    if (req.query.severity) filter.severity = req.query.severity;
    if (req.query.flagged === "true") filter.isFlagged = true;
    if (req.query.ip) filter.ip = req.query.ip;

    const [logs, total] = await Promise.all([
      ActivityLog.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ActivityLog.countDocuments(filter),
    ]);

    res.json({
      logs,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
        limit,
      },
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch logs." });
  }
};

// ─── Get stats / dashboard summary ────────────────────────────────────────────
const getStats = async (req, res) => {
  try {
    const [
      total,
      flagged,
      authFailures,
      injectionAttempts,
      byEventType,
      bySeverity,
      recentActivity,
    ] = await Promise.all([
      ActivityLog.countDocuments(),
      ActivityLog.countDocuments({ isFlagged: true }),
      ActivityLog.countDocuments({ eventType: "auth_login_failed" }),
      ActivityLog.countDocuments({ eventType: "injection_attempt" }),
      ActivityLog.aggregate([
        { $group: { _id: "$eventType", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      ActivityLog.aggregate([
        { $group: { _id: "$severity", count: { $sum: 1 } } },
      ]),
      ActivityLog.find({ isFlagged: true })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    res.json({
      summary: { total, flagged, authFailures, injectionAttempts },
      byEventType,
      bySeverity,
      recentAlerts: recentActivity,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch stats." });
  }
};

// ─── Delete old logs ───────────────────────────────────────────────────────────
const clearOldLogs = async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const result = await ActivityLog.deleteMany({ createdAt: { $lt: cutoff } });
    res.json({ message: `Deleted ${result.deletedCount} logs older than ${days} days.` });
  } catch (err) {
    res.status(500).json({ error: "Failed to clear logs." });
  }
};

module.exports = { getLogs, getStats, clearOldLogs };
