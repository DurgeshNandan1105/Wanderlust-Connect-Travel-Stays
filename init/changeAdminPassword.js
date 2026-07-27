// Change admin password
// Usage: node init/changeAdminPassword.js <new-password>
// Example: node init/changeAdminPassword.js MyNewPass@456

if (process.env.NODE_ENV != "production") {
  require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
}

const mongoose = require("mongoose");
const User = require("../models/user.js");

const newPassword = process.argv[2];
const adminUsername = process.argv[3] || process.env.ADMIN_USERNAME || "admin";

if (!newPassword) {
  console.error("❌ Usage: node init/changeAdminPassword.js <new-password> [admin-username]");
  console.error("   Example: node init/changeAdminPassword.js MyNewPass@456");
  process.exit(1);
}

async function changePassword() {
  await mongoose.connect(process.env.ATLASDB_URL);
  console.log("Connected to MongoDB");

  const admin = await User.findOne({ username: adminUsername });
  if (!admin) {
    console.error(`❌ User "${adminUsername}" not found.`);
    await mongoose.disconnect();
    process.exit(1);
  }

  await admin.setPassword(newPassword);
  await admin.save();

  console.log(`✅ Password changed successfully for "${adminUsername}"!`);
  await mongoose.disconnect();
}

changePassword().catch(err => {
  console.error("Error:", err.message);
  process.exit(1);
});
