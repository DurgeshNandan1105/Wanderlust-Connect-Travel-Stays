const Listing = require("../models/listing");
const PromoBanner = require("../models/promoBanner");
const mbxGeocoding = require('@mapbox/mapbox-sdk/services/geocoding');
const mapToken = process.env.MAP_TOKEN;
const geocodingClient = mbxGeocoding({accessToken: mapToken});

module.exports.index = async (req, res) => {
    const { search, category } = req.query;
    let filter = {};

    if (search && search.trim() !== "") {
        filter.$or = [
            { title: { $regex: search, $options: "i" } },
            { location: { $regex: search, $options: "i" } },
            { country: { $regex: search, $options: "i" } }
        ];
    }

    if (category && category.trim() !== "") {
        filter.category = category;
    }

    const allListings = await Listing.find(filter);
    const banners = await PromoBanner.find({ isActive: true }).sort({ order: 1, createdAt: -1 });
    res.render("listings/index.ejs", { allListings, search: search || "", category: category || "", banners });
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

    let savedListing = await newListing.save();
    console.log(savedListing);
    req.flash("success", "New Listing Created!");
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