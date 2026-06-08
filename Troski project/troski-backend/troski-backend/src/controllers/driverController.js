const QRCode = require("qrcode");
const Driver = require("../models/Driver");

// GET /api/drivers/profile
const getProfile = async (req, res) => {
  res.json({ success: true, driver: req.driver });
};

// PATCH /api/drivers/profile
const updateProfile = async (req, res) => {
  const allowed = ["name", "route", "licencePlate", "momoNumber", "momoProvider", "vehicleType"];
  const updates = {};
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  try {
    const driver = await Driver.findByIdAndUpdate(req.driver._id, updates, {
      new: true, runValidators: true,
    });
    res.json({ success: true, message: "Profile updated.", driver });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/drivers/qr
const getQRCode = async (req, res) => {
  try {
    // Regenerate if missing
    if (!req.driver.qrCodeUrl) {
      const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
      const qrData = `${frontendUrl}/pay?id=${req.driver.troskiId}`;
      req.driver.qrCodeUrl = await QRCode.toDataURL(qrData);
      await req.driver.save();
    }

    res.json({
      success: true,
      troskiId: req.driver.troskiId,
      qrCodeUrl: req.driver.qrCodeUrl,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/drivers/status — toggle online/offline
const updateStatus = async (req, res) => {
  const { isOnline } = req.body;
  try {
    req.driver.isOnline = typeof isOnline === "boolean" ? isOnline : !req.driver.isOnline;
    await req.driver.save();
    res.json({
      success: true,
      message: `You are now ${req.driver.isOnline ? "online" : "offline"}.`,
      isOnline: req.driver.isOnline,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getProfile, updateProfile, getQRCode, updateStatus };
