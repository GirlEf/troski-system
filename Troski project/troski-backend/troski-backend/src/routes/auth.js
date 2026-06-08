const express = require("express");
const { body } = require("express-validator");
const { register, login, logout, getMe } = require("../controllers/authController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.post(
  "/register",
  [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("phone").trim().notEmpty().withMessage("Phone number is required"),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
    body("momoNumber").trim().notEmpty().withMessage("MoMo number is required"),
  ],
  register
);

router.post(
  "/login",
  [
    body("phone").trim().notEmpty().withMessage("Phone number is required"),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  login
);

router.post("/logout", protect, logout);
router.get("/me", protect, getMe);

module.exports = router;
