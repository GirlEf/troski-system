const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const driverSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true, select: false },
    vehicleType: {
      type: String,
      enum: ["trotro", "taxi", "bus", "other"],
      default: "trotro",
    },
    route: { type: String, trim: true },
    licencePlate: { type: String, trim: true, uppercase: true },
    troskiId: { type: String, unique: true },  // e.g. TRK-KWM-0042
    qrCodeUrl: { type: String },               // base64 QR image
    momoNumber: { type: String, trim: true },
    momoProvider: {
      type: String,
      enum: ["mtn", "vodafone", "airteltigo"],
      default: "mtn",
    },
    mtnMomoNumber: { type: String, trim: true },
    vodafoneMomoNumber: { type: String, trim: true },
    airteltigoMomoNumber: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    isOnline: { type: Boolean, default: false },
    totalEarnings: { type: Number, default: 0 },
    totalTrips: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Hash password before saving
driverSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Generate Troski ID before saving new driver
driverSchema.pre("save", async function (next) {
  if (!this.isNew) return next();
  const count = await mongoose.model("Driver").countDocuments();
  const initials = this.name
    .split(" ")
    .map((w) => w[0].toUpperCase())
    .join("")
    .slice(0, 3);
  this.troskiId = `TRK-${initials}-${String(count + 1).padStart(4, "0")}`;
  next();
});

// Compare passwords
driverSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Remove sensitive fields from output
driverSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model("Driver", driverSchema);
