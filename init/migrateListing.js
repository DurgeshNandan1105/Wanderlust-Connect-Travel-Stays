// One-time migration: set all existing listings to 'approved'
// Run: node init/migrateListing.js

if (process.env.NODE_ENV != "production") {
  require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
}

const mongoose = require("mongoose");
const dbUrl = process.env.ATLASDB_URL;

async function migrate() {
  await mongoose.connect(dbUrl);
  console.log("Connected to MongoDB");

  const result = await mongoose.connection.db
    .collection("listings")
    .updateMany(
      { approvalStatus: { $exists: false } },
      { $set: { approvalStatus: "approved", isAutoApproved: false, approvalNote: "" } }
    );

  console.log(`✅ Updated ${result.modifiedCount} existing listings to 'approved' status`);

  // Also set existing users to have proper defaults
  const userResult = await mongoose.connection.db
    .collection("users")
    .updateMany(
      { role: { $exists: false } },
      { $set: { role: "guest", isBanned: false, isVerifiedHost: false, approvedListingsCount: 0 } }
    );

  console.log(`✅ Updated ${userResult.modifiedCount} existing users with role defaults`);

  await mongoose.disconnect();
  console.log("Done!");
}

migrate().catch(err => {
  console.error("Migration error:", err.message);
  process.exit(1);
});
