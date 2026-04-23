const express = require("express");
const { getLogs, getStats, clearOldLogs } = require("../controllers/logController");
const { protect, restrictTo } = require("../middleware/auth");

const router = express.Router();

// All log routes require authentication + analyst/admin role
router.use(protect);
router.use(restrictTo("analyst", "admin"));

router.get("/", getLogs);
router.get("/stats", getStats);
router.delete("/clear", restrictTo("admin"), clearOldLogs);

module.exports = router;
