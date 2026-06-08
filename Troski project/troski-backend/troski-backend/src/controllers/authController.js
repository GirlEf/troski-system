const { validationResult } = require("express-validator");
const QRCode = require("qrcode");
const Driver = require("../models/Driver");
const { generateToken } = require("../utils/token");

// POST /api/auth/register
const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { name, phone, password, vehicleType, route, licencePlate, momoNumber, momoProvider } = req.body;

  try {
    const existing = await Driver.findOne({ phone });
    if (existing) {
      return res.status(409).json({ success: false, message: "Phone number already registered." });
    }

    const driver = await Driver.create({
      name, phone, password, vehicleType, route, licencePlate, momoNumber, momoProvider,
    });

    // Generate QR code as a URL so phones open it as a link, not a phone call
    const params = new URLSearchParams({
      id: driver.troskiId,
      name: driver.name,
      momo: driver.momoNumber,
      provider: driver.momoProvider,
    });
    const qrData = `http://192.168.0.15:5173/pay?${params.toString()}`;
    driver.qrCodeUrl = await QRCode.toDataURL(qrData);
    await driver.save();

    const token = generateToken(driver._id);

    res.status(201).json({
      success: true,
      message: "Driver registered successfully.",
      token,
      driver,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { phone, password } = req.body;

  try {
    const driver = await Driver.findOne({ phone }).select("+password");
    if (!driver || !(await driver.comparePassword(password))) {
      return res.status(401).json({ success: false, message: "Invalid phone number or password." });
    }

    if (!driver.isActive) {
      return res.status(403).json({ success: false, message: "Account deactivated. Contact support." });
    }

    driver.isOnline = true;
    await driver.save();

    const token = generateToken(driver._id);

    res.json({
      success: true,
      message: "Login successful.",
      token,
      driver,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/auth/logout
const logout = async (req, res) => {
  try {
    req.driver.isOnline = false;
    await req.driver.save();
    res.json({ success: true, message: "Logged out successfully." });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ success: true, driver: req.driver });
};

module.exports = { register, login, logout, getMe };
