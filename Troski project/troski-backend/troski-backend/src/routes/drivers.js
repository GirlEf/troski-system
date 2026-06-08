const express = require("express");
const { getProfile, updateProfile, getQRCode, updateStatus } = require("../controllers/driverController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.use(protect);

router.get("/profile", getProfile);
router.patch("/profile", updateProfile);
router.get("/qr", getQRCode);
router.patch("/status", updateStatus);

module.exports = router;
