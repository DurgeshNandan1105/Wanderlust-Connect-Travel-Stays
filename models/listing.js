const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const Review = require("./review.js");

const listingSchema = new Schema({
  title: {
    type: String,
    required: true,
  },
  description: String,
  image: {
    url: String,
    filename: String,   
  },
  images: [
    {
      url: String,
      filename: String,
    }
  ],
  price: {
    type: Number,
    required: true,
    default: 1000,
  },

  location: String,
  country: String,
  category: {
    type: String,
    enum: ["Trending", "Rooms", "Iconic cities", "Mountains", "Castles", "Amazing Pools", "Camping", "Farms", "Arctic", "Domes", "Boats"],
    default: "Trending",
  },
  approvalStatus: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
  },
  approvalNote: { type: String, default: "" },
  isAutoApproved: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  reviews : [
    {
      type: Schema.Types.ObjectId,
      ref: "Review"
    },
  ],
  owner: {
    type: Schema.Types.ObjectId,
    ref:"User",
  },
  geometry: {
     type: {
      type: String, // Don't do `{ location: { type: String } }`
      enum: ['Point'], // 'location.type' must be 'Point'
      required: true
    },
    coordinates: {
      type: [Number],
      required: true
    }
  }
});

listingSchema.post("findOneAndDelete", async (listing) => {
  if(listing) {
await Review.deleteMany({_id: {$in: listing.reviews}});
  }
  });
   


const Listing = mongoose.model("Listing", listingSchema);
module.exports = Listing;