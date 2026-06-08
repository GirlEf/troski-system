const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Driver",
      required: true,
      index: true,
    },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "GHS" },
    method: {
      type: String,
      enum: ["momo", "qr", "ussd", "cash"],
      required: true,
    },
    provider: {
      type: String,
      enum: ["mtn", "vodafone", "airteltigo", "none"],
      default: "none",
    },
    status: {
      type: String,
      enum: ["pending", "success", "failed", "refunded"],
      default: "pending",
    },
    route: { type: String, trim: true },
    reference: { type: String, unique: true }, // external payment reference
    passengerPhone: { type: String },           // optional — for receipts
    metadata: { type: Object, default: {} },    // extra provider data
    syncedAt: { type: Date },                   // for offline queue sync
    isOffline: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Auto-generate reference
transactionSchema.pre("save", function (next) {
  if (!this.reference) {
    this.reference = `TRK-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  }
  next();
});

module.exports = mongoose.model("Transaction", transactionSchema);
