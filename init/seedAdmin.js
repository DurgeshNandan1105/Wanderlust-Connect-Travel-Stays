
if (process.env.NODE_ENV !== "production") {
  require("dotenv").config({
    path: require("path").resolve(__dirname, "../.env"),
  });
}

const mongoose = require("mongoose");
const User = require("../models/user");

const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

const dbUrl = process.env.ATLASDB_URL;

if (!dbUrl) {
  console.error("❌ ATLASDB_URL is missing from .env");
  process.exit(1);
}

if (!ADMIN_USERNAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("❌ Admin credentials are missing from .env");
  process.exit(1);
}

async function seedAdmin() {
  try {
    await mongoose.connect(dbUrl);
    console.log("✅ MongoDB connected");

    let admin = await User.findOne({ username: ADMIN_USERNAME });

    if (admin) {
      console.log(`⚠️ Admin "${ADMIN_USERNAME}" already exists.`);

      // Update password
      await admin.setPassword(ADMIN_PASSWORD);

      // Update other details
      admin.email = ADMIN_EMAIL;
      admin.role = "admin";
      admin.isEmailVerified = true;
      admin.isVerifiedHost = true;
      admin.hostSince = new Date();
      admin.hostApplication = {
        status: "approved",
      };

      await admin.save();

      console.log("✅ Admin password updated successfully.");
      console.log("✅ Admin details updated.");

      await mongoose.disconnect();
      process.exit(0);
    }

    // Create new admin
    admin = new User({
      username: ADMIN_USERNAME,
      email: ADMIN_EMAIL,
      role: "admin",
      isEmailVerified: true,
      isVerifiedHost: true,
      hostSince: new Date(),
      hostApplication: {
        status: "approved",
      },
    });

    await User.register(admin, ADMIN_PASSWORD);

    console.log("🎉 Admin account created successfully!");
    console.log(`Username : ${ADMIN_USERNAME}`);
    console.log(`Email    : ${ADMIN_EMAIL}`);
    console.log(`Role     : admin`);

    await mongoose.disconnect();
    process.exit(0);

  } catch (err) {
    console.error("❌ Error:", err);

    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }

    process.exit(1);
  }
}

seedAdmin();