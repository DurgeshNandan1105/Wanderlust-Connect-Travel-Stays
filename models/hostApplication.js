const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const hostApplicationSchema = new Schema({
  applicant: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  status: {
    type: String,
    enum: ["pending", "under_review", "approved", "rejected"],
    default: "pending",
  },

  // Verification documents (stored on Cloudinary)
  governmentId: {
    url: { type: String, required: true },
    filename: String,
  },
  idType: {
    type: String,
    enum: ["aadhaar", "pan", "passport"],
    required: true,
  },
  selfieWithId: {
    url: String,
    filename: String,
  },
  propertyProof: {
    url: { type: String, required: true },
    filename: String,
  },
  propertyPhotos: [
    {
      url: String,
      filename: String,
    },
  ],

  // Admin review
  adminNotes: { type: String, default: "" },
  reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
  rejectionReason: { type: String, default: "" },

  appliedAt: { type: Date, default: Date.now },
  reviewedAt: Date,
});

module.exports = mongoose.model("HostApplication", hostApplicationSchema);
