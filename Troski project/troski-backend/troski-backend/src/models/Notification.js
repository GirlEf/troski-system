const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Driver",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["payment_received", "payment_failed", "system", "promo"],
      default: "payment_received",
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    amount: { type: Number },
    isRead: { type: Boolean, default: false },
    transaction: { type: mongoose.Schema.Types.ObjectId, ref: "Transaction" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Notification", notificationSchema);
