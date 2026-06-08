const Transaction = require("../models/Transaction");

// Helper: build date range
const dateRange = (unit) => {
  const now = new Date();
  const start = new Date();
  if (unit === "day") start.setHours(0, 0, 0, 0);
  if (unit === "week") start.setDate(now.getDate() - 6);
  if (unit === "month") start.setDate(1), start.setHours(0, 0, 0, 0);
  return { $gte: start, $lte: now };
};

// GET /api/earnings/summary
const getSummary = async (req, res) => {
  const driverId = req.driver._id;

  try {
    const aggregate = (period) =>
      Transaction.aggregate([
        {
          $match: {
            driver: driverId,
            status: "success",
            createdAt: dateRange(period),
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
      ]);

    const [today, week, month] = await Promise.all([
      aggregate("day"),
      aggregate("week"),
      aggregate("month"),
    ]);

    res.json({
      success: true,
      summary: {
        today: {
          total: today[0]?.total || 0,
          trips: today[0]?.count || 0,
        },
        week: {
          total: week[0]?.total || 0,
          trips: week[0]?.count || 0,
        },
        month: {
          total: month[0]?.total || 0,
          trips: month[0]?.count || 0,
        },
        allTime: {
          total: req.driver.totalEarnings,
          trips: req.driver.totalTrips,
        },
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/earnings/daily?days=7
const getDailyBreakdown = async (req, res) => {
  const days = Math.min(parseInt(req.query.days) || 7, 30);
  const driverId = req.driver._id;

  const start = new Date();
  start.setDate(start.getDate() - (days - 1));
  start.setHours(0, 0, 0, 0);

  try {
    const results = await Transaction.aggregate([
      {
        $match: {
          driver: driverId,
          status: "success",
          createdAt: { $gte: start },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
            day: { $dayOfMonth: "$createdAt" },
          },
          total: { $sum: "$amount" },
          trips: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } },
    ]);

    res.json({ success: true, days, breakdown: results });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/earnings/methods
const getMethodBreakdown = async (req, res) => {
  const driverId = req.driver._id;

  try {
    const results = await Transaction.aggregate([
      { $match: { driver: driverId, status: "success" } },
      {
        $group: {
          _id: "$method",
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]);

    const grandTotal = results.reduce((acc, r) => acc + r.total, 0);

    const breakdown = results.map((r) => ({
      method: r._id,
      total: r.total,
      trips: r.count,
      percentage: grandTotal > 0 ? Math.round((r.total / grandTotal) * 100) : 0,
    }));

    res.json({ success: true, breakdown });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getSummary, getDailyBreakdown, getMethodBreakdown };
