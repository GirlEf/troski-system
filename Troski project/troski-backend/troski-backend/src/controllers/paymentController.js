const { initiateMoMoCollection } = require("../utils/hubtel");
const Transaction = require("../models/Transaction");
const Driver = require("../models/Driver");
const Notification = require("../models/Notification");

// POST /api/payments/initiate  — called by PayPage when passenger taps Pay
const initiatePayment = async (req, res) => {
  const { troskiId, passengerPhone, network, amount, route } = req.body;

  if (!troskiId || !passengerPhone || !network || !amount) {
    return res.status(400).json({
      success: false,
      message: "troskiId, passengerPhone, network, and amount are required.",
    });
  }

  try {
    const driver = await Driver.findOne({ troskiId });
    if (!driver) return res.status(404).json({ success: false, message: "Driver not found." });

    // Create pending transaction first so we have a reference
    const transaction = await Transaction.create({
      driver: driver._id,
      amount: parseFloat(amount),
      method: "momo",
      provider: network,
      route: route || driver.route,
      passengerPhone,
      status: "pending",
    });

    // Call Hubtel — send USSD prompt to passenger's phone
    await initiateMoMoCollection({
      customerPhone: passengerPhone,
      network,
      amount,
      reference: transaction.reference,
      description: `Troski fare — ${driver.name}`,
    });

    res.json({
      success: true,
      message: "Check your phone — approve the MoMo prompt to complete payment.",
      reference: transaction.reference,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/payments/callback  — Hubtel webhook (no auth, always return 200 first)
const paymentCallback = async (req, res) => {
  res.json({ success: true }); // acknowledge immediately

  try {
    const { Data, ResponseCode } = req.body;
    const ref = Data?.ClientReference;
    if (!ref) return;

    const transaction = await Transaction.findOne({ reference: ref });
    if (!transaction || transaction.status !== "pending") return;

    const paid = ResponseCode === "0000";
    transaction.status = paid ? "success" : "failed";
    transaction.metadata = { hubtel: Data };
    await transaction.save();

    if (paid) {
      await Driver.findByIdAndUpdate(transaction.driver, {
        $inc: { totalEarnings: transaction.amount, totalTrips: 1 },
      });

      await Notification.create({
        driver: transaction.driver,
        type: "payment_received",
        title: "Payment Received",
        message: `GHS ${transaction.amount.toFixed(2)} received via MoMo${transaction.route ? ` — ${transaction.route}` : ""}`,
        amount: transaction.amount,
        transaction: transaction._id,
      });
    }
  } catch (err) {
    console.error("❌ Hubtel callback error:", err.message);
  }
};

// GET /api/payments/status/:reference  — frontend polls this every 3s
const getPaymentStatus = async (req, res) => {
  try {
    const transaction = await Transaction.findOne({ reference: req.params.reference });
    if (!transaction) return res.status(404).json({ success: false, message: "Transaction not found." });

    res.json({ success: true, status: transaction.status, amount: transaction.amount });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/payments/driver/:troskiId  — PayPage fetches driver info
const getDriverByTroskiId = async (req, res) => {
  try {
    const driver = await Driver.findOne({ troskiId: req.params.troskiId }).select(
      "name route vehicleType momoNumber momoProvider mtnMomoNumber vodafoneMomoNumber troskiId"
    );
    if (!driver) return res.status(404).json({ success: false, message: "Driver not found." });
    res.json({ success: true, driver });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { initiatePayment, paymentCallback, getPaymentStatus, getDriverByTroskiId };
