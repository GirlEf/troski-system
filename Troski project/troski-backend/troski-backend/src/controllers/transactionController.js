const { validationResult } = require("express-validator");
const Transaction = require("../models/Transaction");
const Driver = require("../models/Driver");
const Notification = require("../models/Notification");

// POST /api/transactions — record a new payment
const createTransaction = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { amount, method, provider, route, passengerPhone, isOffline, syncedAt } = req.body;

  try {
    const transaction = await Transaction.create({
      driver: req.driver._id,
      amount,
      method,
      provider: provider || "none",
      route,
      passengerPhone,
      status: "success",
      isOffline: isOffline || false,
      syncedAt: isOffline ? syncedAt || new Date() : undefined,
    });

    // Update driver totals
    await Driver.findByIdAndUpdate(req.driver._id, {
      $inc: { totalEarnings: amount, totalTrips: 1 },
    });

    // Create in-app notification
    await Notification.create({
      driver: req.driver._id,
      type: "payment_received",
      title: "Payment Received",
      message: `GHS ${amount.toFixed(2)} received via ${method.toUpperCase()}${route ? ` — ${route}` : ""}`,
      amount,
      transaction: transaction._id,
    });

    res.status(201).json({
      success: true,
      message: "Transaction recorded.",
      transaction,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/transactions/sync — bulk sync offline transactions
const syncOfflineTransactions = async (req, res) => {
  const { transactions } = req.body;

  if (!Array.isArray(transactions) || transactions.length === 0) {
    return res.status(400).json({ success: false, message: "No transactions to sync." });
  }

  try {
    const results = { synced: 0, failed: 0, errors: [] };

    for (const tx of transactions) {
      try {
        const existing = await Transaction.findOne({ reference: tx.reference });
        if (existing) { results.synced++; continue; }

        await Transaction.create({
          driver: req.driver._id,
          amount: tx.amount,
          method: tx.method,
          provider: tx.provider || "none",
          route: tx.route,
          status: "success",
          isOffline: true,
          syncedAt: new Date(),
          reference: tx.reference,
        });

        await Driver.findByIdAndUpdate(req.driver._id, {
          $inc: { totalEarnings: tx.amount, totalTrips: 1 },
        });

        results.synced++;
      } catch (e) {
        results.failed++;
        results.errors.push({ reference: tx.reference, error: e.message });
      }
    }

    res.json({ success: true, message: `Synced ${results.synced} transaction(s).`, results });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/transactions — driver's transaction history
const getTransactions = async (req, res) => {
  const { page = 1, limit = 20, method, status, from, to } = req.query;

  const filter = { driver: req.driver._id };
  if (method) filter.method = method;
  if (status) filter.status = status;
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) filter.createdAt.$lte = new Date(to);
  }

  try {
    const total = await Transaction.countDocuments(filter);
    const transactions = await Transaction.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      transactions,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/transactions/:id
const getTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      driver: req.driver._id,
    });
    if (!transaction) {
      return res.status(404).json({ success: false, message: "Transaction not found." });
    }
    res.json({ success: true, transaction });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { createTransaction, syncOfflineTransactions, getTransactions, getTransaction };
