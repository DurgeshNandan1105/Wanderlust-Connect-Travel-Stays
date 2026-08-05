const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const promoBannerSchema = new Schema({
  title: {
    type: String,
    required: true,
  },
  subtitle: {
    type: String,
    default: "",
  },
  mediaType: {
    type: String,
    enum: ["image", "video"],
    default: "image",
  },
  videoUrl: {
    type: String,
    default: "",
  },
  image: {
    url: {
      type: String,
      default: "",
    },
    filename: String,
  },
  link: {
    type: String,
    default: "https://wanderlust-connect-travel-stays.onrender.com/listings",
  },
  discountBadge: {
    type: String,
    default: "",
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  order: {
    type: Number,
    default: 0,
  },
  createdBy: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const PromoBanner = mongoose.model("PromoBanner", promoBannerSchema);
module.exports = PromoBanner;
