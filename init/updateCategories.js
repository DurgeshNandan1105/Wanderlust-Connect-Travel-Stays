if (process.env.NODE_ENV !== "production") {
  require("dotenv").config({
    path: require("path").resolve(__dirname, "../.env"),
  });
}

const mongoose = require("mongoose");
const Listing = require("../models/listing");

const dbUrl = process.env.ATLASDB_URL || "mongodb://127.0.0.1:27017/wanderlust";

const categories = [
  "Trending",
  "Rooms",
  "Iconic cities",
  "Mountains",
  "Castles",
  "Amazing Pools",
  "Camping",
  "Farms",
  "Arctic",
  "Domes",
  "Boats",
];

async function updateCategories() {
  console.log("Connecting to MongoDB...");
  await mongoose.connect(dbUrl);
  console.log("Connected to DB successfully.");

  const allListings = await Listing.find({});
  console.log(`Found ${allListings.length} total listings.`);

  let updatedCount = 0;

  for (let i = 0; i < allListings.length; i++) {
    const listing = allListings[i];
    let newCat = categories[i % categories.length];
    const lowerTitle = listing.title.toLowerCase();

    if (
      lowerTitle.includes("cottage") ||
      lowerTitle.includes("beach") ||
      lowerTitle.includes("sea") ||
      lowerTitle.includes("goa")
    ) {
      newCat = "Amazing Pools";
    } else if (
      lowerTitle.includes("mountain") ||
      lowerTitle.includes("retreat")
    ) {
      newCat = "Mountains";
    } else if (
      lowerTitle.includes("loft") ||
      lowerTitle.includes("studio") ||
      lowerTitle.includes("room")
    ) {
      newCat = "Rooms";
    } else if (lowerTitle.includes("palace") || lowerTitle.includes("villa")) {
      newCat = "Castles";
    } else if (
      lowerTitle.includes("treehouse") ||
      lowerTitle.includes("home")
    ) {
      newCat = "Camping";
    } else if (
      lowerTitle.includes("overwater") ||
      lowerTitle.includes("maldives")
    ) {
      newCat = "Boats";
    } else if (
      lowerTitle.includes("downtown") ||
      lowerTitle.includes("city") ||
      lowerTitle.includes("tuscany")
    ) {
      newCat = "Iconic cities";
    }

    listing.category = newCat;
    await listing.save();
    updatedCount++;
    console.log(`Updated listing "${listing.title}" -> category: "${newCat}"`);
  }

  console.log(`✅ Category update complete. ${updatedCount} listings updated.`);
  await mongoose.disconnect();
}

updateCategories().catch((err) => {
  console.error("Error updating categories:", err);
  process.exit(1);
});
