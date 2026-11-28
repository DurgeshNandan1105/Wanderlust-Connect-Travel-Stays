const mongoose = require("mongoose");
const PromoBanner = require("../models/promoBanner.js");

const MONGO_URL = "mongodb://127.0.0.1:27017/wanderlust";

async function main() {
  await mongoose.connect(MONGO_URL);
  console.log("Connected to DB");

  await PromoBanner.deleteMany({});

  const banners = [
    {
      title: "Find Your Next Great Adventure",
      subtitle:
        "Book unique beachfront villas, mountain cabins, and luxury stays",
      mediaType: "video",
      videoUrl: "/videos/banner-video-1.mp4",
      image: {
        url: "https://images.unsplash.com/photo-1488646953014-85cb44e25828",
      },
      link: "/listings",
      discountBadge: "EXPLORE",
      isActive: true,
      order: 1,
    },
    {
      title: "Discover Extraordinary Stays & Escapes",
      subtitle: "Unforgettable travel experiences crafted for your next trip",
      mediaType: "video",
      videoUrl: "/videos/banner-video-2.mp4",
      image: {
        url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e",
      },
      link: "/listings",
      discountBadge: "FEATURED",
      isActive: true,
      order: 2,
    },
  ];

  await PromoBanner.insertMany(banners);
  console.log("Successfully seeded 2 video banners!");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
