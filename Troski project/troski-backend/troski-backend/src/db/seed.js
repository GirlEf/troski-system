require("dotenv").config();
const mongoose = require("mongoose");
const Driver = require("../models/Driver");
const Transaction = require("../models/Transaction");
const Notification = require("../models/Notification");
const connectDB = require("./connect");

const seed = async () => {
  await connectDB();

  console.log("🌱 Seeding database...");

  // Clear existing data
  await Driver.deleteMany({});
  await Transaction.deleteMany({});
  await Notification.deleteMany({});

  // Create sample driver
  const driver = await Driver.create({
    name: "Melanie",
    phone: "0244000001",
    password: "password123",
    vehicleType: "trotro",
    route: "Madina → Circle",
    licencePlate: "GR-1234-24",
    momoNumber: "0543785981",
    momoProvider: "mtn",
    mtnMomoNumber: "0543785981",
    vodafoneMomoNumber: "0503199295",
  });

  console.log(`✅ Driver created: ${driver.name} (${driver.troskiId})`);

  // Create sample transactions over past 7 days
  const methods = ["momo", "qr", "ussd", "cash"];
  const providers = ["mtn", "vodafone", "none", "none"];
  const routes = [
    "Madina → Circle",
    "Circle → Lapaz",
    "Lapaz → Achimota",
    "Achimota → Madina",
    "Madina → Legon",
  ];

  const transactions = [];
  const now = new Date();

  for (let d = 6; d >= 0; d--) {
    const tripsPerDay = Math.floor(Math.random() * 8) + 4;
    for (let t = 0; t < tripsPerDay; t++) {
      const date = new Date(now);
      date.setDate(date.getDate() - d);
      date.setHours(Math.floor(Math.random() * 12) + 6);
      date.setMinutes(Math.floor(Math.random() * 60));

      const methodIdx = Math.floor(Math.random() * 4);
      const amount = parseFloat((Math.random() * 4 + 2).toFixed(2));

      transactions.push({
        driver: driver._id,
        amount,
        method: methods[methodIdx],
        provider: providers[methodIdx],
        route: routes[Math.floor(Math.random() * routes.length)],
        status: "success",
        createdAt: date,
        updatedAt: date,
      });
    }
  }

  // insertMany bypasses pre-save hooks, so generate references manually
  transactions.forEach(t => {
    t.reference = `TRK-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}-${Math.random().toString(36).slice(2, 5)}`;
  });
  const inserted = await Transaction.insertMany(transactions);

  // Update driver totals
  const totalEarnings = transactions.reduce((sum, t) => sum + t.amount, 0);
  await Driver.findByIdAndUpdate(driver._id, {
    totalEarnings: parseFloat(totalEarnings.toFixed(2)),
    totalTrips: transactions.length,
  });

  // Create a few notifications
  await Notification.insertMany([
    {
      driver: driver._id,
      type: "payment_received",
      title: "Payment Received",
      message: "GHS 5.50 received via MOMO — Madina → Circle",
      amount: 5.50,
      transaction: inserted[0]._id,
      isRead: false,
    },
    {
      driver: driver._id,
      type: "system",
      title: "Welcome to Troski!",
      message: "Your account is set up and ready. Start accepting digital payments.",
      isRead: true,
    },
    {
      driver: driver._id,
      type: "promo",
      title: "Zero fees this month",
      message: "All transactions are free during the Troski pilot. Enjoy!",
      isRead: false,
    },
  ]);

  console.log(`✅ ${transactions.length} transactions seeded`);
  console.log(`✅ Notifications seeded`);
  console.log(`\n🔑 Test login credentials:`);
  console.log(`   Phone:    0244000001`);
  console.log(`   Password: password123`);
  console.log(`\n✅ Seed complete!\n`);

  process.exit(0);
};

seed().catch((err) => {
  console.error("❌ Seed failed:", err.message);
  process.exit(1);
});
