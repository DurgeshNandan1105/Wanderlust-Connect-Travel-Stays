require("dotenv").config();
const mongoose = require("mongoose");
const PromoBanner = require("../models/promoBanner.js");

const dbUrl = process.env.ATLASDB_URL || "mongodb://127.0.0.1:27017/wanderlust";

async function main() {
  console.log("Connecting to Atlas DB...");
  await mongoose.connect(dbUrl);
  console.log("Connected to Atlas DB successfully!");

  await PromoBanner.deleteMany({});

  const targetLink =
    "https://wanderlust-connect-travel-stays.onrender.com/listings";

  const banners = [
    {
      title: "Find Your Next Great Adventure",
      subtitle:
        "Book unique beachfront villas, mountain cabins, and luxury stays",
      mediaType: "video",
      videoUrl: "/videos/banner-video-1.mp4",
      image: {
        url: "https://images.unsplash.com/photo-1552733407-5d5c46c3bb3b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80",
      },
      link: targetLink,
      discountBadge: "",
      isActive: true,
      order: 1,
    },
    {
      title: "Discover Extraordinary Stays & Escapes",
      subtitle: "Unforgettable travel experiences crafted for your next trip",
      mediaType: "video",
      videoUrl: "/videos/banner-video-2.mp4",
      image: {
        url: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80",
      },
      link: targetLink,
      discountBadge: "",
      isActive: true,
      order: 2,
    },
    {
      title: "Cozy Beachfront Cottage",
      subtitle: "Enjoy stunning ocean views and easy access to the beach",
      mediaType: "image",
      videoUrl: "",
      image: {
        url: "https://images.unsplash.com/photo-1552733407-5d5c46c3bb3b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80",
      },
      link: targetLink,
      discountBadge: "HOT DEAL",
      isActive: true,
      order: 3,
    },
    {
      title: "Modern Loft in Downtown",
      subtitle: "Stay in the heart of the city in a stylish loft apartment",
      mediaType: "image",
      videoUrl: "",
      image: {
        url: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80",
      },
      link: targetLink,
      discountBadge: "URBAN",
      isActive: true,
      order: 4,
    },
    {
      title: "Peaceful Mountain Retreat",
      subtitle: "Unplug and unwind surrounded by nature and pine forests",
      mediaType: "image",
      videoUrl: "",
      image: {
        url: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80",
      },
      link: targetLink,
      discountBadge: "NATURE",
      isActive: true,
      order: 5,
    },
  ];

  await PromoBanner.insertMany(banners);
  console.log(
    "Successfully updated banners (removed video badge) on Atlas DB!",
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("DB Seed Error:", err);
  process.exit(1);
});
