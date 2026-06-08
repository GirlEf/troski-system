const express = require("express");
const router = express.Router();
const {
  initiatePayment,
  paymentCallback,
  getPaymentStatus,
  getDriverByTroskiId,
} = require("../controllers/paymentController");

// All public — no auth token needed (passengers use these)
router.get("/driver/:troskiId", getDriverByTroskiId);
router.post("/initiate", initiatePayment);
router.post("/callback", paymentCallback);
router.get("/status/:reference", getPaymentStatus);

module.exports = router;
