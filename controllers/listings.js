const Listing = require("../models/listing");
const Review = require("../models/review");
const User = require("../models/user");
const PromoBanner = require("../models/promoBanner");
const Testimonial = require("../models/testimonial");
const mbxGeocoding = require('@mapbox/mapbox-sdk/services/geocoding');
const mapToken = process.env.MAP_TOKEN;
const geocodingClient = mbxGeocoding({accessToken: mapToken});

// Auto-approve threshold: 3+ approved listings and avg rating >= 4.0
const AUTO_APPROVE_LISTINGS_THRESHOLD = 3;
const AUTO_APPROVE_RATING_THRESHOLD = 4.0;

async function shouldAutoApprove(userId) {
  const user = await User.findById(userId);
  if (!user || user.role === "admin") return true; // Admins always auto-approve
  if ((user.approvedListingsCount || 0) < AUTO_APPROVE_LISTINGS_THRESHOLD) return false;

  // Check average rating across all their approved listings
  const userListings = await Listing.find({ owner: userId, approvalStatus: "approved" })
    .populate("reviews");

  let totalRating = 0;
  let reviewCount = 0;
  for (const listing of userListings) {
    for (const review of listing.reviews) {
      totalRating += review.rating || 0;
      reviewCount++;
    }
  }

  if (reviewCount === 0) return false;
  const avgRating = totalRating / reviewCount;
  return avgRating >= AUTO_APPROVE_RATING_THRESHOLD;
}

module.exports.index = async (req, res) => {
    const { search, category } = req.query;
    let filter = {};

    // Role-based listing visibility
    if (req.isAuthenticated() && req.user.role === "admin") {
      // Admin sees all listings
    } else if (req.isAuthenticated() && req.user.role === "host") {
      // Host sees approved listings (or legacy ones without the field) + their own
      filter.$or = [
        { approvalStatus: "approved" },
        { approvalStatus: { $exists: false } },
        { approvalStatus: null },
        { owner: req.user._id },
      ];
    } else {
      // Guests and unauthenticated users only see approved listings (or legacy ones)
      filter.$or = [
        { approvalStatus: "approved" },
        { approvalStatus: { $exists: false } },
        { approvalStatus: null },
      ];
    }

    if (search && search.trim() !== "") {
        const searchFilter = {
          $or: [
            { title: { $regex: search, $options: "i" } },
            { location: { $regex: search, $options: "i" } },
            { country: { $regex: search, $options: "i" } }
          ]
        };
        // Merge search filter with existing filter
        if (filter.$or) {
          filter = { $and: [filter, searchFilter] };
        } else {
          Object.assign(filter, searchFilter);
        }
    }

    if (category && category.trim() !== "") {
        if (filter.$and) {
          filter.$and.push({ category });
        } else {
          filter.category = category;
        }
    }

    const allListings = await Listing.find(filter).populate("owner", "isVerifiedHost username");
    const banners = await PromoBanner.find({ isActive: true }).sort({ order: 1, createdAt: -1 });
    const testimonials = await Testimonial.find({}).populate("author", "username").sort({ createdAt: -1 }).limit(8);
    res.render("listings/index.ejs", { allListings, search: search || "", category: category || "", banners, testimonials });
};


module.exports.renderNewForm = (req, res) => {
    res.render("listings/new.ejs");
};

module.exports.showListing = async (req, res) => {
    let { id } = req.params;
    const listing = await Listing.findById(id).populate({path:"reviews", populate:{
        path:"author",
    },
})
.populate("owner");
    if (!listing) {
        req.flash("error", "Listing you requested for does not exist!"); 
        res.redirect("/listings");   
    }

    // Non-admin, non-owner users cannot see unapproved listings
    if (listing.approvalStatus !== "approved") {
      const isOwner = req.isAuthenticated() && listing.owner._id.equals(req.user._id);
      const isAdmin = req.isAuthenticated() && req.user.role === "admin";
      if (!isOwner && !isAdmin) {
        req.flash("error", "This listing is not yet available.");
        return res.redirect("/listings");
      }
    }

    console.log(listing);
    res.render("listings/show.ejs", { listing });
};

module.exports.createListing = async (req, res) => {

  let response = await geocodingClient
  .forwardGeocode({
  query: req.body.listing.location,
  limit: 1
})
  .send();
  
    const files = req.files || [];
    const newListing = new Listing(req.body.listing);
    newListing.owner = req.user._id;
    newListing.geometry = response.body.features[0].geometry;

    if (files.length > 0) {
      // First image as primary (backward compat)
      newListing.image = { url: files[0].path, filename: files[0].filename };
      // All images in the images array
      newListing.images = files.map(f => ({ url: f.path, filename: f.filename }));
    }

    // Auto-approve logic
    const autoApprove = await shouldAutoApprove(req.user._id);
    if (autoApprove) {
      newListing.approvalStatus = "approved";
      newListing.isAutoApproved = true;
      // Increment approved count
      await User.findByIdAndUpdate(req.user._id, { $inc: { approvedListingsCount: 1 } });
    } else {
      newListing.approvalStatus = "pending";
    }

    let savedListing = await newListing.save();
    console.log(savedListing);

    if (autoApprove) {
      req.flash("success", "New Listing Created!");
    } else {
      req.flash("success", "🕐 Listing submitted for review! Our team will approve it shortly.");
    }
    res.redirect("/listings");
};

module.exports.renderEditForm = async (req, res) => {
        let { id } = req.params;
        const listing = await Listing.findById(id);
        if (!listing) {
            req.flash("error", "Listing you requested for does not exist!"); 
            return res.redirect("/listings");   
        }
        let originalImageUrl = listing.image.url;
       originalImageUrl = originalImageUrl.replace(
  "/upload/",
  "/upload/w_250/"
);
        res.render("listings/edit.ejs", { listing,   originalImageUrl });
    };

   module.exports.updateListing = async (req, res) => {
    let { id } = req.params;

    const listing = await Listing.findById(id);

    if (!listing) {
        req.flash("error", "Listing does not exist!");
        return res.redirect("/listings");
    }

    // Update text/details
    Object.assign(listing, req.body.listing);

    // Handle multiple new images
    const files = req.files || [];

    if (files.length > 0) {
        const newImgs = files.map(file => ({
            url: file.path,
            filename: file.filename
        }));

        // Add new images to existing gallery
        listing.images.push(...newImgs);

        // Keep first image as primary/backward-compatible image
        if (!listing.image || !listing.image.url) {
            listing.image = newImgs[0];
        }
    }

    await listing.save();

    req.flash("success", "Listing updated!");
    res.redirect(`/listings/${id}`);
};

module.exports.destroyListing = async (req, res) => {
        let { id } = req.params;
        let deletedListing = await Listing.findByIdAndDelete(id);
        req.flash("success", "Listing Deleted!");
        res.redirect("/listings");
    };