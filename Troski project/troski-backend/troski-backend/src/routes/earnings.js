const express = require("express");
const { getSummary, getDailyBreakdown, getMethodBreakdown } = require("../controllers/earningsController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.use(protect);

router.get("/summary", getSummary);
router.get("/daily", getDailyBreakdown);
router.get("/methods", getMethodBreakdown);

module.exports = router;
