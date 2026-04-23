const ActivityLog = require("../models/ActivityLog");
const jwt = require("jsonwebtoken");

// ─── Suspicious Pattern Detection ─────────────────────────────────────────────
const SUSPICIOUS_PATTERNS = [
  /(\$where|\$gt|\$lt|\$ne|\$in|\$nin|\$or|\$and)/i, // NoSQL injection
  /(<script|javascript:|onerror=|onload=|eval\()/i,   // XSS
  /(union\s+select|drop\s+table|insert\s+into|delete\s+from)/i, // SQL injection
  /(\.\.\/|\.\.\\|%2e%2e)/i,                          // Path traversal
  /(cmd\.exe|\/bin\/sh|\/bin\/bash|powershell)/i,     // Command injection
];

function detectSuspicious(req) {
  const toCheck = JSON.stringify({
    query: req.query,
    body: req.body,
    params: req.params,
  });

  for (const pattern of SUSPICIOUS_PATTERNS) {
    if (pattern.test(toCheck)) return true;
  }
  return false;
}

function getSeverity(eventType, statusCode) {
  if (eventType === "injection_attempt") return "critical";
  if (eventType === "auth_login_failed") return "high";
  if (eventType === "unauthorized_access") return "high";
  if (eventType === "rate_limit_hit") return "medium";
  if (statusCode >= 500) return "medium";
  return "low";
}

function getEventType(req, statusCode) {
  const path = req.path.toLowerCase();

  if (path.includes("/auth/login") && req.method === "POST") {
    return statusCode === 200 ? "auth_login_success" : "auth_login_failed";
  }
  if (path.includes("/auth/register")) return "auth_register";
  if (path.includes("/auth/logout")) return "auth_logout";
  if (statusCode === 401) return "auth_token_invalid";
  if (statusCode === 403) return "unauthorized_access";
  if (statusCode === 429) return "rate_limit_hit";
  return "api_access";
}

const activityLogger = async (req, res, next) => {
  const startTime = Date.now();

  // Check for suspicious patterns BEFORE processing
  const isSuspicious = detectSuspicious(req);

  // Override res.json to capture status code
  const originalJson = res.json.bind(res);
  res.json = function (data) {
    res.locals.responseData = data;
    return originalJson(data);
  };

  res.on("finish", async () => {
    try {
      const responseTime = Date.now() - startTime;
      const statusCode = res.statusCode;

      // Extract user from JWT if present
      let userId = null;
      let username = "anonymous";
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith("Bearer ")) {
        try {
          const token = authHeader.split(" ")[1];
          const decoded = jwt.verify(token, process.env.JWT_SECRET);
          userId = decoded.id;
          username = decoded.username || "authenticated_user";
        } catch (_) {}
      }

      const eventType = isSuspicious
        ? "injection_attempt"
        : getEventType(req, statusCode);

      const severity = getSeverity(eventType, statusCode);

      await ActivityLog.create({
        method: req.method,
        endpoint: req.originalUrl,
        statusCode,
        responseTime,
        userId,
        username,
        ip: req.ip || req.headers["x-forwarded-for"] || "unknown",
        userAgent: req.headers["user-agent"] || "unknown",
        eventType,
        severity,
        isFlagged: isSuspicious || severity === "critical" || severity === "high",
        details: isSuspicious
          ? "Suspicious payload pattern detected in request"
          : undefined,
      });
    } catch (err) {
      console.error("ActivityLogger error:", err.message);
    }
  });

  next();
};

module.exports = activityLogger;
