const express = require("express");
const { body } = require("express-validator");
const {
  createTransaction,
  syncOfflineTransactions,
  getTransactions,
  getTransaction,
} = require("../controllers/transactionController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.use(protect);

router.post(
  "/",
  [
    body("amount").isFloat({ min: 0.01 }).withMessage("Amount must be greater than 0"),
    body("method").isIn(["momo", "qr", "ussd", "cash"]).withMessage("Invalid payment method"),
  ],
  createTransaction
);

router.post("/sync", syncOfflineTransactions);
router.get("/", getTransactions);
router.get("/:id", getTransaction);

module.exports = router;
